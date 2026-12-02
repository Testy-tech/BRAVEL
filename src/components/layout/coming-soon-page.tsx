type ComingSoonPageProps = {
  title: string;
};

export function ComingSoonPage({ title }: ComingSoonPageProps) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-24 lg:px-8">
      <p className="eyebrow">Coming soon</p>
      <h1 className="text-[clamp(2.25rem,5vw,4rem)] leading-none tracking-[-0.045em] text-ink">{title}</h1>
      <p className="text-ink/65">This page is being written.</p>
    </section>
  );
}
