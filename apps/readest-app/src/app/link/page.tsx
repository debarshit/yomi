import { redirect } from 'next/navigation';

// YOMI: rejected upstream device-link / QR sign-in (Biblophile auth is used).
export default function Page() {
  redirect('/library');
}
