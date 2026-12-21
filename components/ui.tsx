// Figma-гийн component-уудтай тохирох жижиг UI хэсгүүд.
import type { ComponentProps, ReactNode } from "react";

// Товчны төрөл: үндсэн (хар), туслах (цагаан), аюултай үйлдэл (улаан)
type Variant = "primary" | "secondary" | "danger";

// Төрөл бүрийн өнгө
const variants: Record<Variant, string> = {
  primary: "bg-dark text-white hover:bg-black border-dark",
  secondary: "bg-white text-ink hover:bg-bg border-line",
  danger: "bg-danger text-white hover:opacity-90 border-danger",
};

/** Товчны загварын класс. Товч шиг харагдах холбоос (<Link>)-д ч ашиглана. block = бүтэн өргөн */
export function buttonClass(variant: Variant = "primary", block = false) {
  return `inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark disabled:opacity-50 ${variants[variant]} ${block ? "h-[42px] w-full" : ""}`;
}

/** Товч. <button>-ы бүх шинжийг (onClick, disabled, type …) дамжуулж болно */
export function Button({
  variant = "primary",
  block = false,
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; block?: boolean }) {
  return <button className={`${buttonClass(variant, block)} ${className}`} {...props} />;
}

/** Бичих талбар, сонголтын нийтлэг загвар. text-base (16px): утсан дээр дарахад хуудас томрохоос сэргийлнэ */
export const inputClass =
  "h-10 w-full rounded-md border border-line bg-white px-3 text-base placeholder:text-muted focus:outline-2 focus:outline-dark";

/** Жагсаалт доторх бичвэр товч (Засах, Устгах…). -my-2 py-2: харагдах байдлыг өөрчлөхгүйгээр дарах талбайг томруулна */
export const linkClass = "-my-2 inline-block cursor-pointer py-2 text-[13px] font-semibold hover:underline";

/** Хуудасны гарчиг: бүх хуудсанд ижил хэмжээтэй */
export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <h1 className="text-[26px] leading-tight font-extrabold sm:text-[32px]">{children}</h1>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
  );
}

/** Гарчигтай бичих талбар. Гарчиг дээр дарахад талбар идэвхжинэ (htmlFor = id) */
export function Field({ label, id, ...props }: ComponentProps<"input"> & { label: string; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        {...props}
      />
    </div>
  );
}

/** Цагаан дэвсгэртэй хэсэг. Хуудасны бүх блок үүн дотор байна */
export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-xl bg-white px-4 py-5 sm:px-6 ${className}`}>{children}</section>;
}

/** Картын гарчиг: дээрээ жижиг бичиг (eyebrow), доор нь том гарчиг */
export function CardTitle({ eyebrow, title, dark = false }: { eyebrow: string; title?: string; dark?: boolean }) {
  return (
    <div>
      <div className={`text-[11px] font-bold uppercase tracking-wide ${dark ? "text-zinc-400" : "text-muted"}`}>{eyebrow}</div>
      {title && <h2 className="mt-0.5 text-[19px] font-bold">{title}</h2>}
    </div>
  );
}

/** Гишүүний дугуй зураг. Зураггүй бол нэрийн эхний 2 үсгийг харуулна */
export function Avatar({ name, size = "md", src }: { name: string; size?: "md" | "lg"; src?: string }) {
  const s = size === "lg" ? "size-[52px] text-base" : "size-8 text-[11px]";
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- Supabase-ийн түр (signed) URL
    return <img src={src} alt="" aria-hidden className={`shrink-0 rounded-full border border-line object-cover ${s}`} />;
  }
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full border border-line bg-soft font-bold text-muted ${s}`}>
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

/** Жижиг саарал шошго: «3 үлдсэн», «Өдөр бүр» гэх мэт */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-muted">{children}</span>;
}

/** Маягтын улаан алдааны бичиг. Алдаагүй бол юу ч зурахгүй */
export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-[13px] font-semibold text-danger">
      {children}
    </p>
  );
}
