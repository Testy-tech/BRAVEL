type ComingSoonPageProps = {
  title: string;
};

export function ComingSoonPage({ title }: ComingSoonPageProps) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">Coming soon.</p>
    </section>
  );
}
