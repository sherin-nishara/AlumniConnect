import type { CollegeVerificationStatus, Role } from "@prisma/client";

export type NavIconName =
  | "home"
  | "feed"
  | "briefcase"
  | "users"
  | "message"
  | "user"
  | "shield"
  | "link";

export type SidebarLink = {
  href: string;
  label: string;
  icon: NavIconName;
};

/** Primary navigation for active students and alumni (3-column shell). */
export function getMemberSidebarNav(): SidebarLink[] {
  return [
    { href: "/dashboard", label: "Dashboard", icon: "home" },
    { href: "/feed", label: "Feed", icon: "feed" },
    { href: "/jobs", label: "Jobs", icon: "briefcase" },
    { href: "/network", label: "Network", icon: "users" },
    { href: "/connections", label: "Requests", icon: "link" },
    { href: "/messages", label: "Messages", icon: "message" },
    { href: "/profile", label: "Profile", icon: "user" },
  ];
}

/** Bottom nav: five primary routes for mobile. */
export function getMobileNav(): SidebarLink[] {
  return [
    { href: "/dashboard", label: "Home", icon: "home" },
    { href: "/feed", label: "Feed", icon: "feed" },
    { href: "/jobs", label: "Jobs", icon: "briefcase" },
    { href: "/network", label: "Network", icon: "users" },
    { href: "/messages", label: "Chat", icon: "message" },
  ];
}

export function shouldUseMemberShell(
  role: Role,
  collegeVerificationStatus: CollegeVerificationStatus,
): boolean {
  return (
    (role === "STUDENT" || role === "ALUMNI") &&
    collegeVerificationStatus === "ACTIVE"
  );
}

/**
 * Active state for sidebar / mobile nav. `/profile` is only the edit page; viewing others is `/profile/[userId]` and should highlight Network.
 */
export function isNavLinkActive(pathname: string, href: string): boolean {
  const base = href.split("#")[0];

  if (base === "/dashboard") {
    return pathname === "/dashboard" || pathname === "/dashboard/";
  }
  if (base === "/profile") {
    return pathname === "/profile" || pathname === "/profile/";
  }
  if (base === "/network") {
    return (
      pathname === "/network" ||
      pathname.startsWith("/network/") ||
      /^\/profile\/[^/]+$/.test(pathname)
    );
  }
  if (base === "/feed") {
    return pathname === "/feed" || pathname.startsWith("/feed/");
  }
  if (base === "/jobs") {
    return pathname === "/jobs" || pathname.startsWith("/jobs/");
  }
  if (base === "/messages") {
    return pathname === "/messages" || pathname.startsWith("/messages/");
  }
  if (base === "/connections") {
    return pathname.startsWith("/connections");
  }

  return pathname === base || pathname.startsWith(`${base}/`);
}
