"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Bookmark, LogOut } from "lucide-react";
import AccountMenu, { type MenuItem } from "./account-menu";
import { authUrl, signOut, startHosting, userName } from "./auth";
import { readHostProfile } from "./host";
import { useSavedSoon } from "./reminders";
import WelcomeNote from "./welcome-note";

const links = [
  { href: "/", label: "Explore" },
  { href: "/saved", label: "Saved" },
  { href: "/my-tickets", label: "Tickets" },
];

/**
 * Shared attendee header.
 * Signed out: "Log in" + ink "Sign up". Signed in (any role): the account menu with "Log out".
 * No host profile yet: a quiet "Become a host" link next to the avatar (hidden on narrow phones);
 * with one, the menu has "Switch to hosting" instead.
 */
export default function SiteNav({
  search,
}: {
  /** Explore's own search field, left of the account links */
  search?: ReactNode;
}) {
  const pathname = usePathname();
  const [user, setUser] = useState("");
  const [hasHostProfile, setHasHostProfile] = useState(false);
  const savedSoon = useSavedSoon();
  const savedLabel = savedSoon ? "Saved, one starts soon" : "Saved";

  useEffect(() => {
    setUser(userName());
    setHasHostProfile(Boolean(readHostProfile()));
  }, []);

  const here = () =>
    typeof window === "undefined" ? "/" : location.pathname + location.search;
  // Browsing works without an account, so logging out just reloads the attendee side.
  const logout = () => {
    signOut();
    window.location.assign("/");
  };
  // "Switch to hosting" (only shown once a host profile exists): the organizer workspace.
  const switchToHosting = (e: React.MouseEvent) => {
    e.preventDefault();
    startHosting();
    window.location.assign("/organizer");
  };
  const goToAuth = (mode: "login" | "signup") => (e: React.MouseEvent) => {
    e.preventDefault();
    window.location.assign(authUrl(here(), { mode }));
  };
  const menu: MenuItem[] = [
    ...(hasHostProfile
      ? [
          { label: "Host profile", href: "/organizer/setup?edit=1" },
          {
            label: "Switch to hosting",
            href: "/organizer",
            onClick: switchToHosting,
          },
        ]
      : []),
    {
      label: "Log out",
      onClick: logout,
      icon: <LogOut size={15} aria-hidden="true" />,
    },
  ];

  return (
    <header className={"el-nav" + (user ? "" : " el-nav--guest")}>
      <a className="el-nav__logo" href="/">
        <span className="el-nav__mark" aria-hidden="true">
          e
        </span>
        <span className="el-nav__wordmark">eventloop</span>
        <span className="el-nav__city">Madrid</span>
      </a>
      <nav className="el-nav__links" aria-label="Main">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <a
              key={link.href}
              href={link.href}
              className={
                "el-nav__link" +
                (active ? " el-nav__link--active" : "") +
                (link.href === "/" ? "" : " el-nav__link--member")
              }
              aria-current={active ? "page" : undefined}
              aria-label={link.href === "/saved" ? savedLabel : undefined}
            >
              {link.label}
              {link.href === "/saved" && savedSoon && <span className="el-nav__dot" aria-hidden="true" />}
            </a>
          );
        })}
      </nav>
      <span className="el-nav__spacer" />
      {search}
      {/* Signed out on phones there is no room for the "Saved" link, so it is an icon there */}
      <a className="el-nav__saved" href="/saved" aria-label={savedLabel}>
        <Bookmark aria-hidden="true" />
        {savedSoon && <span className="el-nav__dot" aria-hidden="true" />}
      </a>
      {user ? (
        <>
          {!hasHostProfile && (
            <a className="el-nav__link el-nav__become" href="/organizer/setup">
              Become a host
            </a>
          )}
          <AccountMenu name={user} items={menu} />
        </>
      ) : (
        <>
          <a
            className="el-nav__link"
            href="/auth?mode=login"
            onClick={goToAuth("login")}
          >
            Log in
          </a>
          <a
            className="el-nav__join"
            href="/auth?mode=signup"
            onClick={goToAuth("signup")}
          >
            Sign up
          </a>
        </>
      )}
      <WelcomeNote />
    </header>
  );
}
