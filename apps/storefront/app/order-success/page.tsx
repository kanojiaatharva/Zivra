import OrderSuccessClient from './view';

export default function OrderSuccessPage({
  searchParams,
}: {
  searchParams?: { orderId?: string };
}) {
  return <OrderSuccessClient orderId={searchParams?.orderId ?? null} />;
}


