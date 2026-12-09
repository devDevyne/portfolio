const items = [
  { href: "#about", label: "About" },
  { href: "#work", label: "Work" },
  { href: "#contact", label: "Contact" },
];

export default function MainNavigation() {
  return (
    <nav aria-label="메인 메뉴" className="col-span-2 sm:col-span-1">
      <ul className="flex flex-wrap gap-x-6 sm:gap-x-8">
        {items.map(({ href, label }) => (
          <li key={href}>
            <a href={href} className="group inline-flex min-h-11 items-center gap-2.5 text-sm font-medium transition-colors hover:text-accent">
              <span aria-hidden="true" className="h-px w-3 bg-accent/45 transition-colors group-hover:bg-accent" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
