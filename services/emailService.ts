import { resend } from '../lib/resend';

export const sendVerificationEmail = async (email: string) => {
  return await resend.emails.send({
    from: 'onboarding@resend.dev',
    to: [email],
    subject: 'Verify your account',
    html: '<p>Click here to verify</p>',
  });
};