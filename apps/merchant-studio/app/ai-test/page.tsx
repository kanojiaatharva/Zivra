import { redirect } from 'next/navigation';

export default function AiTestRedirectPage() {
  redirect('/web-lab?tab=ai');
}
