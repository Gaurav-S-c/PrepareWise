
import { useEffect, useMemo, useRef, useState } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Bookmark,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  Code2,
  Coffee,
  GraduationCap,
  House,
  LogOut,
  Menu,
  Rocket,
  Search,
  Settings,
  UserRound,
  Video,
  X,
  ArrowUpRight,
  Command,
  Cat,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

// --------------------------------------------------
// Navigation
// --------------------------------------------------

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: House, end: true },
      { label: "Learning Hub", to: "/learning", icon: BookOpen },
      {
        label: "Interview Practice",
        to: "/interview",
        icon: Video,
        end: true,
      },
    ],
  },
  {
    label: "YOUR JOURNEY",
    items: [
      {
        label: "Learning Progress",
        to: "/progress/learning",
        icon: ChartNoAxesCombined,
      },
      {
        label: "Interview History",
        to: "/progress/interviews",
        icon: ChartNoAxesCombined,
      },
      { label: "Bookmarks", to: "/bookmarks", icon: Bookmark },
    ],
  },
];

const searchItems = [
  {
    label: "Dashboard",
    description: "Your preparation overview",
    category: "Workspace",
    to: "/dashboard",
    icon: House,
    keywords: "home overview",
  },
  {
    label: "Learning Hub",
    description: "Explore topics and concepts",
    category: "Learning",
    to: "/learning",
    icon: BookOpen,
    keywords: "study topics concepts learn",
  },
  {
    label: "Interview Practice",
    description: "Start a new mock interview",
    category: "Interview",
    to: "/interview",
    icon: Video,
    keywords: "mock interview practice questions",
  },
  {
    label: "Learning Progress",
    description: "Review your learning activity",
    category: "Progress",
    to: "/progress/learning",
    icon: ChartNoAxesCombined,
    keywords: "statistics quizzes scores",
  },
  {
    label: "Interview History",
    description: "View completed interviews",
    category: "Progress",
    to: "/progress/interviews",
    icon: CalendarDays,
    keywords: "reports previous sessions results",
  },
  {
    label: "Bookmarks",
    description: "Your saved learning resources",
    category: "Learning",
    to: "/bookmarks",
    icon: Bookmark,
    keywords: "saved resources",
  },
  {
    label: "Settings",
    description: "Manage your account and profile",
    category: "Account",
    to: "/settings",
    icon: Settings,
    keywords: "profile password avatar email",
  },
];

// --------------------------------------------------
// Avatar configuration
// Keep this in sync with Settings.jsx
// --------------------------------------------------

const avatars = [
  {
    id: "avatar-student",
    icon: GraduationCap,
  },
  {
    id: "avatar-developer",
    icon: Code2,
  },
  {
    id: "avatar-thinker",
    icon: BrainCircuit,
  },
  {
    id: "avatar-explorer",
    icon: Rocket,
  },
  {
    id: "avatar-reader",
    icon: BookOpen,
  },
  {
    id: "avatar-cat",
    icon: Cat,
  },
  {
    id: "avatar-coffee",
    icon: Coffee,
  },
  {
    id: "avatar-classic",
    icon: UserRound,
  },
];

function getAvatarIcon(avatarId) {
  return (
    avatars.find((avatar) => avatar.id === avatarId)?.icon ||
    UserRound
  );
}

// --------------------------------------------------
// Brand
// --------------------------------------------------

function Brand() {
  return (
    <NavLink
      to="/dashboard"
      className="flex items-center gap-3 px-5 py-6"
    >
      <span className="flex h-9 w-9 items-center justify-center border border-sage bg-sage text-lg font-medium text-white font-mono">
        P
      </span>

      <span className="font-mono text-[20px] font-medium tracking-tight text-ink">
        PrepareWise<span className="text-sage">.</span>
      </span>
    </NavLink>
  );
}

// --------------------------------------------------
// Sidebar
// --------------------------------------------------

function SidebarContent({
  onNavigate,
  onSignOut,
  signingOut,
}) {
  return (
    <>
      <Brand />

      <div className="mx-5 mb-6 border-t border-line" />

      <nav className="min-h-0 flex-1 space-y-7 overflow-y-auto px-3">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-3 px-3 font-mono text-[11px] font-medium tracking-[0.16em] text-muted">
              {group.label}
            </p>

            <div className="space-y-1">
              {group.items.map(({ label, to, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    [
                      "group flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-all duration-200",
                      isActive
                        ? to.startsWith("/interview")
                          ? "border-[#A45D45]/30 bg-[#A45D45]/10 font-medium text-[#A45D45]"
                          : to.startsWith("/progress")
                            ? "border-[#526B80]/30 bg-[#526B80]/10 font-medium text-[#526B80]"
                            : "border-sage/30 bg-sage/10 font-medium text-sage"
                        : "border-transparent text-ink/85 hover:border-line hover:bg-[#F5F2E9] hover:text-ink",
                    ].join(" ")
                  }
                >
                  <Icon size={17} strokeWidth={1.6} className={[
                    "shrink-0",
                    to.startsWith("/interview") ? "text-[#A45D45]" :
                    to.startsWith("/progress") ? "text-[#526B80]" :
                    to.startsWith("/learning") ? "text-[#53664C]" : "",
                  ].join(" ")} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mx-5 border-t border-line" />

      <div className="space-y-1 p-3">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            [
              "flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-all duration-200",
              isActive
                ? "border-sage/30 bg-sage/10 font-medium text-sage"
                : "border-transparent text-ink/85 hover:border-line hover:bg-[#F5F2E9] hover:text-ink",
            ].join(" ")
          }
        >
          <Settings size={17} strokeWidth={1.6} />
          Settings
        </NavLink>

        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-md border border-transparent px-3 py-2.5 text-sm text-ink/85 transition-all duration-200 hover:border-rose/30 hover:bg-rose/10 hover:text-rose disabled:opacity-60"
        >
          <LogOut size={17} strokeWidth={1.6} />
          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
        </button>
      </div>
    </>
  );
}

// --------------------------------------------------
// Page title
// --------------------------------------------------

function pageTitle(pathname) {
  if (pathname.startsWith("/progress/learning")) return "Learning Progress";
  if (pathname.startsWith("/progress/interviews")) return "Interview History";
  if (pathname.startsWith("/learning/")) return "Your Learning Session";
  if (pathname === "/learning") return "Learning Hub";

  if (pathname.startsWith("/interview/") && pathname !== "/interview") {
    return "Interview Session";
  }

  if (pathname === "/interview") return "Interview Practice";
  if (pathname === "/bookmarks") return "Your Bookmarks";
  if (pathname === "/settings") return "Settings";
  if (pathname === "/onboarding") return "Choose Your Path";

  return "Dashboard";
}

// --------------------------------------------------
// Search palette
// --------------------------------------------------

function SearchPalette({
  open,
  onClose,
  navigate,
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef(null);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) return searchItems;

    return searchItems.filter((item) => {
      const searchableText = [
        item.label,
        item.description,
        item.category,
        item.keywords,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedQuery);
    });
  }, [query]);

  useEffect(() => {
    if (!open) return;

    setQuery("");
    setActiveIndex(0);

    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  function selectItem(item) {
    if (!item) return;

    navigate(item.to);
    onClose();
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      setActiveIndex((current) =>
        Math.min(current + 1, filteredItems.length - 1)
      );
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      setActiveIndex((current) =>
        Math.max(current - 1, 0)
      );
    }

    if (event.key === "Enter") {
      event.preventDefault();
      selectItem(filteredItems[activeIndex]);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-ink/30 px-4 pt-[15vh] backdrop-blur-[2px] sm:pt-[18vh]">
      <button
        type="button"
        aria-label="Close search"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[560px] overflow-hidden border border-line bg-paper shadow-lg">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search size={19} className="shrink-0 text-sage" />

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Where would you like to go?"
            aria-label="Search workspace pages"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />

          <button
            type="button"
            onClick={onClose}
            className="border border-line px-2 py-1 font-mono text-[11px] text-muted transition hover:bg-[#E8E1D3]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-3">
          <p className="mb-2 px-2 font-mono text-[11px] tracking-[0.15em] text-muted">
            {query ? "SEARCH RESULTS" : "QUICK NAVIGATION"}
          </p>

          {filteredItems.length > 0 ? (
            <div className="space-y-1">
              {filteredItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = index === activeIndex;

                return (
                  <button
                    key={item.to}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectItem(item)}
                    className={[
                      "flex w-full items-center gap-3 px-3 py-3 text-left transition",
                      isActive
                        ? "bg-sage/10 text-sage"
                        : "text-ink hover:bg-[#E8E1D3]",
                    ].join(" ")}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-line bg-[#E8E1D3]">
                      <Icon size={17} strokeWidth={1.6} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">
                        {item.label}
                      </span>

                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {item.description}
                      </span>
                    </span>

                    <span className="hidden items-center gap-1 font-mono text-[11px] text-muted sm:flex">
                      {item.category}
                      <ArrowUpRight size={12} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-10 text-center">
              <Search
                size={23}
                strokeWidth={1.3}
                className="mx-auto text-muted"
              />

              <p className="mt-3 text-sm text-ink">
                No matching pages found.
              </p>

              <p className="mt-1 text-xs text-muted">
                Try searching for learning, interview, progress or settings.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-[#E8E1D3]/50 px-5 py-3">
          <span className="font-mono text-[11px] text-muted">
            PREPAREWISE / QUICK SEARCH
          </span>

          <span className="font-mono text-[11px] text-muted">
            ↑ ↓ NAVIGATE · ENTER OPEN
          </span>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Profile dropdown
// --------------------------------------------------

function ProfileMenu({
  profile,
  user,
  onSignOut,
  signingOut,
  navigate,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const AvatarIcon = getAvatarIcon(profile.avatar_url);

  const displayName =
    profile.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Your account";

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function openSettings() {
    setOpen(false);
    navigate("/settings");
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        aria-label="Open profile menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center gap-2 rounded-md border border-transparent p-1.5 transition hover:border-line hover:bg-[#E8E1D3]"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-sage/40 bg-sage/10 text-sage">
          <AvatarIcon size={17} strokeWidth={1.7} />
        </span>

        <ChevronDown
          size={14}
          className={`hidden text-muted transition-transform sm:block ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-3 w-[260px] border border-line bg-paper shadow-lg">
          <div className="border-b border-line p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sage/40 bg-sage/10 text-sage">
                <AvatarIcon size={20} strokeWidth={1.6} />
              </span>

              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {displayName}
                </p>

                <p className="mt-1 truncate text-xs text-muted">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            <p className="mt-3 font-mono text-[11px] tracking-wider text-sage">
              PREPAREWISE MEMBER
            </p>
          </div>

          <div className="space-y-1 p-2">
            <button
              type="button"
              onClick={openSettings}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-ink/80 transition hover:bg-[#E8E1D3] hover:text-sage"
            >
              <UserRound size={16} />
              Account & profile
              <ArrowUpRight size={13} className="ml-auto text-muted" />
            </button>

            <button
              type="button"
              onClick={openSettings}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-ink/80 transition hover:bg-[#E8E1D3] hover:text-sage"
            >
              <Settings size={16} />
              Settings
            </button>
          </div>

          <div className="border-t border-line p-2">
            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-rose transition hover:bg-rose/10 disabled:opacity-60"
            >
              <LogOut size={16} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// Main application layout
// --------------------------------------------------

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [profile, setProfile] = useState({
    full_name: "",
    avatar_url: "avatar-classic",
  });

  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const title = pageTitle(location.pathname);

  // -----------------------------------------------
  // Load the saved profile
  // -----------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      if (!user?.id) {
        setProfile({
          full_name: "",
          avatar_url: "avatar-classic",
        });
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", user.id)
        .single();

      if (cancelled) return;

      if (error) {
        console.error("Unable to load profile:", error);
        return;
      }

      setProfile({
        full_name: data?.full_name || "",
        avatar_url: data?.avatar_url || "avatar-classic",
      });
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // -----------------------------------------------
  // Global search shortcut
  // -----------------------------------------------

  useEffect(() => {
    function handleShortcut(event) {
      const isSearchShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k";

      if (isSearchShortcut) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }

    document.addEventListener("keydown", handleShortcut);

    return () => {
      document.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  // -----------------------------------------------
  // Sign out
  // -----------------------------------------------

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Sign out failed:", error);
      alert(error.message || "Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function openSearch() {
    setSearchOpen(true);
  }

  return (
    <div className="min-h-screen bg-paper text-ink lg:flex">

      {/* Desktop sidebar */}

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-[#E8E1D3] lg:flex">
        <SidebarContent
          onSignOut={handleSignOut}
          signingOut={signingOut}
        />

        <div className="border-t border-line px-6 py-5">
          <p className="font-mono text-xs text-sage">
            Learn with intention.
          </p>

          <p className="mt-1 font-mono text-[11px] tracking-[0.12em] text-muted">
            PREPARE FOR WHAT'S NEXT
          </p>
        </div>
      </aside>

      {/* Mobile navigation drawer */}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />

          <aside className="absolute inset-y-0 left-0 flex w-[280px] max-w-[90vw] flex-col border-r border-line bg-[#E8E1D3] shadow-lg">
            <div className="flex items-center justify-between">
              <Brand />

              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="mr-4 rounded-md p-2 text-ink transition hover:bg-[#E8E1D3]"
              >
                <X size={19} />
              </button>
            </div>

            <SidebarContent
              onNavigate={() => setMobileMenuOpen(false)}
              onSignOut={handleSignOut}
              signingOut={signingOut}
            />
          </aside>
        </div>
      )}

      {/* Main workspace */}

      <div className="min-w-0 flex-1 lg:ml-[248px]">

        {/* Top header */}

        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-line bg-paper/90 px-5 backdrop-blur-md sm:px-8 lg:px-10">

          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-ink transition hover:bg-[#E8E1D3] lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div className="hidden min-w-0 sm:block">
              <p className="font-mono text-[11px] tracking-[0.16em] text-muted">
                PREPAREWISE / WORKSPACE
              </p>

              <p className="mt-1 truncate font-mono text-lg font-medium text-ink">
                {title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">

            {/* Desktop search */}

            <button
              type="button"
              onClick={openSearch}
              className="hidden h-9 w-[260px] items-center gap-2 rounded-md border border-line bg-[#E8E1D3]/50 px-3 text-left transition hover:border-teal focus:border-teal md:flex"
            >
              <Search size={15} className="shrink-0 text-muted" />

              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">
                Search your workspace...
              </span>

              <span className="flex items-center gap-1 font-mono text-[11px] text-muted">
                <Command size={11} />
                K
              </span>
            </button>

            {/* Mobile search */}

            <button
              type="button"
              aria-label="Search workspace"
              onClick={openSearch}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-[#E8E1D3]/50 text-muted transition hover:border-teal hover:text-teal md:hidden"
            >
              <Search size={17} />
            </button>

            {/* Profile */}

            <ProfileMenu
              profile={profile}
              user={user}
              onSignOut={handleSignOut}
              signingOut={signingOut}
              navigate={navigate}
            />
          </div>
        </header>

        {/* Page content */}

        <main className="mx-auto w-full max-w-[1600px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>

      {/* Global search overlay */}

      <SearchPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        navigate={navigate}
      />
    </div>
  );
}
