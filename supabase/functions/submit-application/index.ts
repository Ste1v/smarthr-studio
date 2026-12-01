import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_PDF_BYTES = 10 * 1024 * 1024;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getClientIp(req: Request): string {
  const cf = req.headers.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Server configuration error' }, 500);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const contentType = req.headers.get('content-type') || '';
    let companyId = '';
    let jobId: string | null = null;
    let candidateName = '';
    let candidateEmail = '';
    let candidatePhone = '';
    let cvText = '';
    let coverNote = '';
    let websiteHp = '';
    let submittedAfterMs = 0;
    let turnstileToken = '';
    let cvFile: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      companyId = String(form.get('company_id') || '').trim();
      const rawJob = String(form.get('job_id') || '').trim();
      jobId = rawJob || null;
      candidateName = String(form.get('candidate_name') || '').trim();
      candidateEmail = String(form.get('candidate_email') || '').trim().toLowerCase();
      candidatePhone = String(form.get('candidate_phone') || '').trim();
      cvText = String(form.get('cv_text') || '').trim();
      coverNote = String(form.get('cover_note') || '').trim();
      websiteHp = String(form.get('website_hp') || '').trim();
      submittedAfterMs = Number(form.get('submitted_after_ms') || 0);
      turnstileToken = String(form.get('turnstile_token') || '').trim();
      const maybeFile = form.get('cv_file');
      if (maybeFile instanceof File && maybeFile.size > 0) {
        cvFile = maybeFile;
      }
    } else {
      const body = (await req.json()) as Record<string, unknown>;
      companyId = String(body.company_id || '').trim();
      const rawJob = String(body.job_id || '').trim();
      jobId = rawJob || null;
      candidateName = String(body.candidate_name || '').trim();
      candidateEmail = String(body.candidate_email || '').trim().toLowerCase();
      candidatePhone = String(body.candidate_phone || '').trim();
      cvText = String(body.cv_text || '').trim();
      coverNote = String(body.cover_note || '').trim();
      websiteHp = String(body.website_hp || '').trim();
      submittedAfterMs = Number(body.submitted_after_ms || 0);
      turnstileToken = String(body.turnstile_token || '').trim();
    }

    // 1. Honeypot & form timing anti-bot checks
    if (websiteHp.length > 0) {
      return jsonResponse({ error: 'Invalid submission detected' }, 400);
    }

    if (submittedAfterMs > 0 && submittedAfterMs < 1500) {
      return jsonResponse({ error: 'Please take a moment before submitting your application.' }, 429);
    }

    // Optional Turnstile verification if TURNSTILE_SECRET_KEY is configured
    const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY')?.trim();
    if (turnstileSecret) {
      if (!turnstileToken) {
        return jsonResponse({ error: 'Verification challenge required' }, 400);
      }
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: turnstileSecret,
          response: turnstileToken,
          remoteip: getClientIp(req),
        }),
      });
      const verifyJson = (await verifyRes.json()) as { success?: boolean };
      if (!verifyJson.success) {
        return jsonResponse({ error: 'Bot verification failed' }, 400);
      }
    }

    // 2. Field validation
    if (!companyId || !candidateName || !candidateEmail || !cvText) {
      return jsonResponse({ error: 'Missing required application fields' }, 400);
    }

    if (
      candidateName.length > 200 ||
      candidateEmail.length > 254 ||
      candidatePhone.length > 50 ||
      cvText.length > 50000 ||
      coverNote.length > 5000
    ) {
      return jsonResponse({ error: 'Input exceeds allowed length limits' }, 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)) {
      return jsonResponse({ error: 'Invalid email address' }, 400);
    }

    // 3. Server-side rate limiting
    const ipHash = await sha256Hex(getClientIp(req));
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [{ count: ipCount }, { count: emailCount }] = await Promise.all([
      supabaseAdmin
        .from('application_rate_limits')
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .gte('created_at', fifteenMinAgo),
      supabaseAdmin
        .from('application_rate_limits')
        .select('id', { count: 'exact', head: true })
        .eq('candidate_email', candidateEmail)
        .gte('created_at', oneHourAgo),
    ]);

    if ((ipCount ?? 0) >= 5 || (emailCount ?? 0) >= 3) {
      return jsonResponse(
        { error: 'RATE_LIMIT_EXCEEDED', message: 'Too many submissions. Please try again later.' },
        429
      );
    }

    let dupQuery = supabaseAdmin
      .from('application_rate_limits')
      .select('id', { count: 'exact', head: true })
      .eq('candidate_email', candidateEmail)
      .eq('company_id', companyId)
      .gte('created_at', oneDayAgo);

    if (jobId) {
      dupQuery = dupQuery.eq('job_id', jobId);
    } else {
      dupQuery = dupQuery.is('job_id', null);
    }

    const { count: dupCount } = await dupQuery;
    if ((dupCount ?? 0) >= 1) {
      return jsonResponse(
        { error: 'RATE_LIMIT_EXCEEDED', message: 'You have already submitted an application recently.' },
        429
      );
    }

    // 4. Verify company & active job ownership
    const { data: compData, error: compErr } = await supabaseAdmin
      .from('companies')
      .select('id')
      .eq('id', companyId)
      .maybeSingle();

    if (compErr || !compData) {
      return jsonResponse({ error: 'Company portal not found' }, 404);
    }

    if (jobId) {
      const { data: jobData, error: jobErr } = await supabaseAdmin
        .from('jobs')
        .select('id')
        .eq('id', jobId)
        .eq('company_id', companyId)
        .eq('is_active', true)
        .maybeSingle();

      if (jobErr || !jobData) {
        return jsonResponse({ error: 'Selected position is not active or not found' }, 400);
      }
    }

    // 5. Validate & upload PDF to private 'cvs' bucket using service_role
    let cvUrl = '';
    let cvFilename = 'cv-text.txt';

    if (cvFile) {
      if (cvFile.size > MAX_PDF_BYTES) {
        return jsonResponse({ error: 'PDF file exceeds the 10 MB size limit' }, 400);
      }
      const bytes = new Uint8Array(await cvFile.arrayBuffer());
      if (!hasPdfMagicHeader(bytes)) {
        return jsonResponse({ error: 'Uploaded file must be a valid PDF document' }, 400);
      }
      const safeName = cvFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
      const storagePath = `${companyId}/${Date.now()}-${finalName}`;

      const { error: uploadErr } = await supabaseAdmin.storage.from('cvs').upload(storagePath, bytes, {
        contentType: 'application/pdf',
        cacheControl: '3600',
        upsert: false,
      });

      if (uploadErr) {
        return jsonResponse({ error: uploadErr.message || 'CV upload failed' }, 500);
      }

      cvUrl = storagePath;
      cvFilename = cvFile.name;
    }

    // 6. Insert application with strictly server-controlled status & null AI fields
    const { error: insertErr } = await supabaseAdmin.from('applications').insert({
      company_id: companyId,
      job_id: jobId,
      candidate_name: candidateName,
      candidate_email: candidateEmail,
      candidate_phone: candidatePhone,
      cv_url: cvUrl,
      cv_filename: cvFilename,
      cv_text: cvText,
      cover_note: coverNote,
      status: 'new',
      ai_score: null,
      ai_summary: null,
      ai_strengths: [],
      ai_weaknesses: [],
      ai_analyzed_at: null,
    });

    if (insertErr) {
      return jsonResponse({ error: insertErr.message }, 500);
    }

    await supabaseAdmin.from('application_rate_limits').insert({
      ip_hash: ipHash,
      candidate_email: candidateEmail,
      company_id: companyId,
      job_id: jobId,
    });

    return jsonResponse({ success: true }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected server error';
    return jsonResponse({ error: msg }, 500);
  }
});
