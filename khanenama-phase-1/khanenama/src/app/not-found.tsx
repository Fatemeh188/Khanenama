import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-brown-700">۴۰۴</p>
      <h1 className="text-xl font-bold">این صفحه پیدا نشد (یا هنوز ساخته نشده است)</h1>
      <p className="text-brown-800/80">ممکن است آدرس را اشتباه وارد کرده باشید یا صفحه در فازهای بعدی اضافه شود.</p>
      <ButtonLink href="/">بازگشت به صفحه اصلی</ButtonLink>
    </Container>
  );
}
