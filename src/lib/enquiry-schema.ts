/** Shared by the enquiry form and the optional serverless endpoint. */
import { z } from 'zod';

export const enquirySchema = z.object({
  intent: z.enum(['samples', 'quote']),
  name: z.string().trim().min(2, 'Please tell us your name.').max(120),
  email: z.string().trim().email('Please check the email address.'),
  phone: z.string().trim().regex(/^$|^[+\d][\d\s()-]{6,20}$/, 'Please check the phone number.'),
  role: z.string().max(60).optional().default(''),
  interest: z.string().min(1, 'Choose the material you are interested in.'),
  shades: z.string().max(200).optional().default(''),
  message: z.string().trim().min(10, 'A few words about the project, please.').max(3000),
});
export type Enquiry = z.infer<typeof enquirySchema>;

export function enquiryText(e: Enquiry) {
  return [
    e.intent === 'samples' ? '*Sample order*' : '*Quote request*',
    `*Name:* ${e.name}`,
    `*Email:* ${e.email}`,
    e.phone && `*Phone:* ${e.phone}`,
    e.role && `*I am:* ${e.role}`,
    `*Material:* ${e.interest}`,
    e.shades && `*Shades:* ${e.shades}`,
    '',
    e.message,
  ].filter((l) => l !== undefined && l !== false && l !== null).join('\n');
}
