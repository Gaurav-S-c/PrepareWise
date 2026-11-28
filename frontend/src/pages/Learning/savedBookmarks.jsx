
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bookmark,
  BookmarkX,
  ExternalLink,
  LoaderCircle,
  Search,
  Video,
  BookOpen,
  FileText,
  Trash2,
  Library,
  ArrowUpRight,
} from "lucide-react";
import { learningRepository } from "../../services/learningRepository";

const filters = [
  { label: "All resources", value: "all" },
  { label: "Concepts", value: "concept" },
  { label: "Videos", value: "video" },
  { label: "Articles", value: "article" },
];

function ResourceIcon({ type }) {
  if (type === "video") return <Video size={19} />;
  if (type === "article") return <FileText size={19} />;
  return <BookOpen size={19} />;
}

function getResourceAccent(type) {
  if (type === "video") {
    return {
      text: "text-[#526B80]",
      background: "bg-[#E0E7EB]",
      border: "border-[#AABAC7]",
      label: "VIDEO",
    };
  }

  if (type === "article") {
    return {
      text: "text-[#78602F]",
      background: "bg-[#DCCB9E]",
      border: "border-[#BDAA78]",
      label: "ARTICLE",
    };
  }

  return {
    text: "text-[#53664C]",
    background: "bg-[#E3E8DB]",
    border: "border-[#AAB6A2]",
    label: "CONCEPT",
  };
}

export default function SavedBookmarks() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadBookmarks() {
      setLoading(true);
      setError("");

      try {
        const result = await learningRepository.getBookmarks();

        if (!cancelled) {
          setBookmarks(result || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load bookmarks.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadBookmarks();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredBookmarks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return bookmarks.filter((bookmark) => {
      const matchesType =
        activeFilter === "all" ||
        bookmark.resource_type === activeFilter;

      const matchesSearch =
        !query ||
        bookmark.title?.toLowerCase().includes(query) ||
        bookmark.description?.toLowerCase().includes(query);

      return matchesType && matchesSearch;
    });
  }, [bookmarks, activeFilter, search]);

  function handleOpenBookmark(bookmark) {
    if (bookmark.resource_type !== "concept") return;

    const separatorIndex = bookmark.resource_id.lastIndexOf(":");

    const topic =
      separatorIndex !== -1
        ? bookmark.resource_id.slice(0, separatorIndex)
        : bookmark.title;

    const conceptName =
      separatorIndex !== -1
        ? bookmark.resource_id.slice(separatorIndex + 1)
        : bookmark.title;

    let savedRoadmap = null;

    try {
      savedRoadmap = JSON.parse(
        sessionStorage.getItem("preparewise_learning_roadmap") || "null"
      );
    } catch {
      savedRoadmap = null;
    }

    const concepts =
      savedRoadmap?.topic === topic && savedRoadmap?.concepts?.length
        ? savedRoadmap.concepts
        : [
            {
              name: conceptName,
              description: bookmark.description || "",
            },
          ];

    navigate(`/learning/${encodeURIComponent(conceptName)}`, {
      state: {
        topic,
        concept: {
          name: conceptName,
          description: bookmark.description || "",
        },
        concepts,
      },
    });
  }

  async function handleRemove(bookmark) {
    if (removing[bookmark.id]) return;

    setRemoving((previous) => ({
      ...previous,
      [bookmark.id]: true,
    }));

    setError("");

    try {
      await learningRepository.removeBookmark(bookmark.id);

      setBookmarks((previous) =>
        previous.filter((item) => item.id !== bookmark.id)
      );
    } catch (err) {
      setError(err.message || "Could not remove the bookmark.");
    } finally {
      setRemoving((previous) => ({
        ...previous,
        [bookmark.id]: false,
      }));
    }
  }

  const conceptCount = bookmarks.filter(
    (item) => item.resource_type === "concept"
  ).length;

  const videoCount = bookmarks.filter(
    (item) => item.resource_type === "video"
  ).length;

  const articleCount = bookmarks.filter(
    (item) => item.resource_type === "article"
  ).length;

  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-8 pb-10">
      {/* Page heading */}
      <header className="border-b border-line pb-7">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#62546F]">
          <Library size={14} />
          Personal library
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="font-mono text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Saved Bookmarks<span className="text-[#62546F]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#66685F]">
              Your collection of useful concepts, videos, and learning
              resources. Pick up where your curiosity left off.
            </p>
          </div>

          <div className="flex items-center gap-3 border border-[#B9A9C7] bg-[#DDD5E5] px-4 py-3">
            <Bookmark size={18} className="text-[#62546F]" />
            <div>
              <p className="font-mono text-xl font-medium leading-none text-ink">
                {bookmarks.length}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-wider text-[#66685F]">
                Saved items
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Collection overview */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="min-w-0 border border-line border-t-2 border-t-[#53664C] bg-[#E3E8DB] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#53664C]">
            <BookOpen size={15} />
            <span className="font-mono text-[11px] uppercase tracking-wider">
              Concepts
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-medium tabular-nums text-ink">{conceptCount}</p>
        </div>

        <div className="min-w-0 border border-line border-t-2 border-t-[#526B80] bg-[#E0E7EB] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#526B80]">
            <Video size={15} />
            <span className="font-mono text-[11px] uppercase tracking-wider">
              Videos
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-medium tabular-nums text-ink">{videoCount}</p>
        </div>

        <div className="min-w-0 border border-line border-t-2 border-t-[#78602F] bg-[#DCCB9E] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#78602F]">
            <FileText size={15} />
            <span className="font-mono text-[11px] uppercase tracking-wider">
              Articles
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-medium tabular-nums text-ink">{articleCount}</p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="border border-[#A45D45]/40 bg-[#F1DFD7] px-4 py-3 text-sm text-[#873F2D]"
        >
          {error}
        </div>
      )}

      {/* Search and filters */}
      <section className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="group relative w-full min-w-0 border border-line bg-[#FBF9F4] transition-all hover:border-[#62546F] focus-within:border-[#62546F] focus-within:ring-2 focus-within:ring-[#62546F]/20 focus-within:bg-white lg:max-w-sm">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#66685F] transition-colors group-focus-within:text-[#62546F]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your library..."
              className="w-full min-w-0 border-0 bg-transparent py-3 pl-10 pr-4 text-base text-ink !outline-none !ring-0 focus:!outline-none focus-visible:!outline-none focus:!ring-0 placeholder:text-[#66685F]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setActiveFilter(filter.value)}
                className={`border px-4 py-2.5 text-sm transition-colors ${
                  activeFilter === filter.value
                    ? "border-[#62546F] bg-[#62546F] text-white"
                    : "border-line bg-[#FBF9F4] text-[#66685F] hover:border-[#62546F] hover:text-[#62546F]"
                }`}
              >
                {filter.label}
                {filter.value === "all" && (
                  <span className="ml-2 font-mono opacity-90">
                    {bookmarks.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 border border-line bg-[#F3EAD4] text-sm text-[#66685F]">
            <LoaderCircle size={18} className="animate-spin text-[#62546F]" />
            Loading your library...
          </div>
        ) : filteredBookmarks.length === 0 ? (
          /* Empty state */
          <div className="flex min-h-72 flex-col items-center justify-center border border-dashed border-line bg-[#EAE4EE] px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center border border-[#B9A9C7] bg-[#DDD5E5]">
              <BookmarkX size={24} className="text-[#62546F]" />
            </div>

            <h2 className="mt-5 font-mono text-xl text-ink">
              {bookmarks.length === 0
                ? "Your library is waiting."
                : "Nothing found here."}
            </h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-[#66685F]">
              {bookmarks.length === 0
                ? "Save useful concepts and learning resources as you explore. They will be collected here."
                : "Try a different search term or switch to another resource category."}
            </p>

            {bookmarks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("all");
                }}
                className="mt-5 text-xs font-medium text-[#62546F] underline underline-offset-4 hover:text-ink"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          /* Bookmark collection */
          <div className="grid gap-4 md:grid-cols-2">
            {filteredBookmarks.map((bookmark, index) => {
              const accent = getResourceAccent(bookmark.resource_type);

              return (
                <article
                  key={bookmark.id}
                  className="group flex min-w-0 flex-col justify-between border border-line border-t-2 border-t-[#62546F] bg-[#FBF9F4] p-5 transition-all duration-200 hover:border-[#62546F] hover:shadow-md sm:p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center border ${accent.border} ${accent.background} ${accent.text}`}
                        >
                          <ResourceIcon type={bookmark.resource_type} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-mono text-[11px] tracking-wider ${accent.text}`}
                            >
                              {accent.label}
                            </span>
                            <span className="text-[11px] text-[#66685F]">
                              / {String(index + 1).padStart(2, "0")}
                            </span>
                          </div>

                          <h2 className="mt-2 break-words font-mono text-lg font-medium leading-7 text-ink">
                            {bookmark.resource_type === "concept" ? (
                              <button
                                type="button"
                                onClick={() => handleOpenBookmark(bookmark)}
                                className="text-left transition hover:text-[#53664C]"
                              >
                                {bookmark.title}
                              </button>
                            ) : (
                              bookmark.title
                            )}
                          </h2>
                        </div>
                      </div>

                      <Bookmark
                        size={17}
                        className="mt-1 shrink-0 text-[#62546F]"
                      />
                    </div>

                    {bookmark.description && (
                      <p className="mt-5 line-clamp-3 break-words text-sm leading-6 text-[#66685F]">
                        {bookmark.description}
                      </p>
                    )}

                    <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                      Saved{" "}
                      {bookmark.created_at
                        ? new Date(bookmark.created_at).toLocaleDateString()
                        : "date unavailable"}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <div className="flex flex-wrap items-center gap-4">
                      {bookmark.resource_type === "concept" && (
                        <button
                          type="button"
                          onClick={() => handleOpenBookmark(bookmark)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#53664C] transition hover:text-ink"
                        >
                          Open concept
                          <ArrowUpRight size={14} />
                        </button>
                      )}

                      {bookmark.resource_url && (
                        <a
                          href={bookmark.resource_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526B80] transition hover:text-ink"
                        >
                          Open resource
                          <ExternalLink size={13} />
                        </a>
                      )}

                      {!bookmark.resource_url &&
                        bookmark.resource_type !== "concept" && (
                          <span className="text-xs text-[#66685F]">
                            Saved resource
                          </span>
                        )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(bookmark)}
                      disabled={removing[bookmark.id]}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#873F2D] transition hover:bg-[#F1DFD7] hover:text-[#873F2D] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {removing[bookmark.id] ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="border-t border-line pt-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#66685F]">
          PREPAREWISE / YOUR LEARNING LIBRARY
        </p>
      </footer>
    </main>
  );
}
