// Supabase Edge Function: Scheduled Background Deadline Reminders
// Schedule via Supabase Cron (e.g., every 5 minutes) so reminders deliver even when the browser is closed.
// Required Edge Function Secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, REMINDER_FROM_EMAIL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? '';
const fromEmail = Deno.env.get('REMINDER_FROM_EMAIL') ?? 'TaskFlow <reminders@taskflow.app>';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const nowIso = new Date().toISOString();

  const { data: dueTasks, error: queryError } = await supabase
    .from('tasks')
    .select('id, user_id, title, due_date, due_time, reminder_at')
    .lte('reminder_at', nowIso)
    .eq('reminder_sent', false)
    .neq('status', 'completed')
    .limit(100);

  if (queryError) {
    return new Response(JSON.stringify({ error: queryError.message }), { status: 500 });
  }

  let processed = 0;

  for (const task of dueTasks ?? []) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, notify_email_reminders')
      .eq('id', task.user_id)
      .single();

    await supabase.from('notifications').insert({
      user_id: task.user_id,
      task_id: task.id,
      title: `Reminder: ${task.title}`,
      message: task.due_date
        ? `Scheduled reminder for task due ${task.due_date}${task.due_time ? ` at ${task.due_time.slice(0, 5)}` : ''}.`
        : 'Scheduled reminder for your task.',
      type: 'reminder',
    });

    if (profile?.notify_email_reminders && resendApiKey) {
      const { data: authUser } = await supabase.auth.admin.getUserById(task.user_id);
      const email = authUser?.user?.email;

      if (email) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [email],
            subject: `TaskFlow Reminder: ${task.title}`,
            html: `<p>Hi ${profile.full_name || 'there'},</p><p>This is a reminder for your task <strong>${task.title}</strong>${task.due_date ? ` due on ${task.due_date}` : ''}.</p>`,
          }),
        });
      }
    }

    await supabase.from('tasks').update({ reminder_sent: true }).eq('id', task.id);
    processed += 1;
  }

  return new Response(JSON.stringify({ processed }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
