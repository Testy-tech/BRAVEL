/** Standard app pages: centred, max width, consistent padding. The dashboard sits outside this group. */
export default function PageLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col px-4 pt-8 pb-20 sm:px-6 lg:px-10 lg:pt-10">{children}</div>;
}
