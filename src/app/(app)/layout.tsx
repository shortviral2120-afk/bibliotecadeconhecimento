import Link from "next/link";

export default function LayoutApp({ children }: LayoutProps<"/">) {
  const item = "flex min-h-11 items-center rounded-lg px-3 font-medium";
  return (
    <>
      <header className="border-b border-borda bg-superficie">
        <nav className="mx-auto flex w-full max-w-5xl items-center gap-1 px-2 py-2 sm:px-3">
          <Link href="/" className={`${item} mr-auto font-semibold`}>
            Biblioteca
          </Link>
          <Link href="/" className={item}>
            Início
          </Link>
          <Link href="/modulos" className={item}>
            Módulos
          </Link>
          <Link href="/adicionar" className={`${item} bg-destaque text-white`}>
            Adicionar
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">{children}</main>
    </>
  );
}
