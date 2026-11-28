
import { useEffect, useState } from "react";
import {
  UserRound,
  GraduationCap,
  Code2,
  BrainCircuit,
  Rocket,
  BookOpen,
  Cat,
  Coffee,
  Camera,
  Save,
  LoaderCircle,
  CheckCircle2,
  ChevronDown,
  LockKeyhole,
  Mail,
  LogOut,
  Trash2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { accountService } from "../../services/accountService";

const AVATARS = [
  { id: "avatar-student", label: "Student", icon: GraduationCap, color: "bg-[#e8ddca]", foreground: "text-[#813d28]" },
  { id: "avatar-developer", label: "Developer", icon: Code2, color: "bg-[#dce8e1]", foreground: "text-[#315b45]" },
  { id: "avatar-thinker", label: "Thinker", icon: BrainCircuit, color: "bg-[#e7e0ef]", foreground: "text-[#70528b]" },
  { id: "avatar-explorer", label: "Explorer", icon: Rocket, color: "bg-[#f3e1d5]", foreground: "text-[#a7472c]" },
  { id: "avatar-reader", label: "Reader", icon: BookOpen, color: "bg-[#dce6ed]", foreground: "text-[#42677e]" },
  { id: "avatar-cat", label: "Cat", icon: Cat, color: "bg-[#eee1d5]", foreground: "text-[#906143]" },
  { id: "avatar-coffee", label: "Coffee", icon: Coffee, color: "bg-[#e8e0d5]", foreground: "text-[#73553c]" },
  { id: "avatar-classic", label: "Classic", icon: UserRound, color: "bg-[#e5e5df]", foreground: "text-[#5e6658]" },
];

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function AvatarPreview({ avatarId, size = "large" }) {
  const avatar = AVATARS.find((item) => item.id === avatarId) || AVATARS[7];
  const Icon = avatar.icon;

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full ${avatar.color} ${avatar.foreground} ${
        size === "large" ? "h-20 w-20" : "h-12 w-12"
      }`}
    >
      <Icon size={size === "large" ? 34 : 22} strokeWidth={1.6} />
    </div>
  );
}

export default function Settings() {
  const { user, session } = useAuth();
  const navigate = useNavigate();

  const [openSection, setOpenSection] = useState(null);
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("avatar-classic");
  const [originalName, setOriginalName] = useState("");
  const [originalAvatar, setOriginalAvatar] = useState("avatar-classic");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");

const [changingPassword, setChangingPassword] = useState(false);
const [passwordError, setPasswordError] = useState("");
const [passwordSuccess, setPasswordSuccess] = useState("");

const [newEmail, setNewEmail] = useState("");
const [updatingEmail, setUpdatingEmail] = useState(false);
const [emailError, setEmailError] = useState("");
const [emailSuccess, setEmailSuccess] = useState("");

const [deletePassword, setDeletePassword] = useState("");
const [deleteConfirmation, setDeleteConfirmation] = useState("");
const [deletingAccount, setDeletingAccount] = useState(false);
const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, avatar_url, created_at")
          .eq("id", user.id)
          .single();

        if (error) throw error;
        if (!mounted) return;

        const name = data.full_name || "";
        const avatar = data.avatar_url || "avatar-classic";

        setFullName(name);
        setAvatarUrl(avatar);
        setOriginalName(name);
        setOriginalAvatar(avatar);
      } catch (err) {
        if (mounted) {
          setError(err.message || "Unable to load your profile.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  async function handleSave(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = fullName.trim();

    if (!trimmedName) {
      setError("Your name cannot be empty.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Your name cannot exceed 100 characters.");
      return;
    }

    if (
      trimmedName === originalName &&
      avatarUrl === originalAvatar
    ) {
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: trimmedName,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;

      setFullName(trimmedName);
      setOriginalName(trimmedName);
      setOriginalAvatar(avatarUrl);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(event) {
  event.preventDefault();

  setPasswordError("");
  setPasswordSuccess("");

  if (!currentPassword || !newPassword || !confirmPassword) {
    setPasswordError("Please fill in all password fields.");
    return;
  }

  if (newPassword.length < 8) {
    setPasswordError("Your new password must contain at least 8 characters.");
    return;
  }

  if (newPassword !== confirmPassword) {
    setPasswordError("New password and confirmation do not match.");
    return;
  }

  if (currentPassword === newPassword) {
    setPasswordError("Your new password must be different from the current password.");
    return;
  }

  setChangingPassword(true);

  try {
    // Verify the current password.
    const { error: verifyError } =
      await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

    if (verifyError) {
      throw new Error("Your current password is incorrect.");
    }

    // Update the password.
    const { error: updateError } =
      await supabase.auth.updateUser({
        password: newPassword,
      });

    if (updateError) throw updateError;

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setPasswordSuccess("Your password has been changed successfully.");
  } catch (err) {
    setPasswordError(
      err.message || "Unable to change your password. Please try again."
    );
  } finally {
    setChangingPassword(false);
  }
}

async function handleUpdateEmail(event) {
  event.preventDefault();

  setEmailError("");
  setEmailSuccess("");

  const trimmedEmail = newEmail.trim().toLowerCase();

  if (!trimmedEmail) {
    setEmailError("Please enter your new email address.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    setEmailError("Please enter a valid email address.");
    return;
  }

  if (trimmedEmail === user?.email?.toLowerCase()) {
    setEmailError("Your new email must be different from your current email.");
    return;
  }

  setUpdatingEmail(true);

  try {
    const { error } = await supabase.auth.updateUser({
      email: trimmedEmail,
    });

    if (error) throw error;

    setEmailSuccess(
      `A confirmation link has been sent to ${trimmedEmail}. Check your inbox to complete the email change.`
    );

    setNewEmail("");
  } catch (err) {
    setEmailError(
      err.message || "Unable to update your email. Please try again."
    );
  } finally {
    setUpdatingEmail(false);
  }
}

async function handleSignOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Sign out error:", error);
    return;
  }

  navigate("/login", { replace: true });
}
async function handleDeleteAccount(event) {
  event.preventDefault();
  setDeleteError("");

  if (deleteConfirmation !== "DELETE") {
    setDeleteError('Please type "DELETE" to confirm.');
    return;
  }

  if (!deletePassword) {
    setDeleteError("Please enter your current password.");
    return;
  }

  if (!session?.access_token) {
    setDeleteError("Your session has expired. Please sign in again.");
    return;
  }

  setDeletingAccount(true);

  try {
    await accountService.deleteAccount(
      deletePassword,
      session.access_token
    );

    // Clear the local Supabase session after account deletion.
    await supabase.auth.signOut({ scope: "local" });

    navigate("/login", { replace: true });
  } catch (error) {
    setDeleteError(
      error.message || "Unable to delete your account. Please try again."
    );
  } finally {
    setDeletingAccount(false);
  }
}

  const hasChanges =
    fullName.trim() !== originalName ||
    avatarUrl !== originalAvatar;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-sage" size={28} />
      </div>
    );
  }

return (
  <div className="mx-auto w-full max-w-4xl space-y-6 pb-12">
    {/* Page heading */}
    <header className="border-b border-line pb-7">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal">
        ACCOUNT / PREFERENCES
      </p>
      <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-mono text-3xl tracking-tight text-ink sm:text-4xl">
            Settings<span className="text-sage">.</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#66685F]">
            Manage your profile, security and account preferences.
          </p>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-[#66685F]">
          PERSONAL WORKSPACE
        </p>
      </div>
    </header>

    <section className="border border-line bg-[#E8E1D3] p-5 sm:p-6">
          {/* Profile overview */}
          <div className="flex items-center gap-4 sm:gap-5">
            <AvatarPreview avatarId={originalAvatar} />
            <div className="min-w-0">
              <h3 className="break-words font-mono text-xl text-ink">
                {originalName || "Your profile"}
              </h3>
              <p className="mt-1 break-all text-sm text-[#66685F]">
                {user?.email}
              </p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                MEMBER SINCE {formatDate(user?.created_at)}
              </p>
            </div>
          </div>

    </section>
    <div className="space-y-3">
      <section className="min-w-0 border border-line bg-[#FBF9F4]">
        <button type="button" onClick={() => setOpenSection(previous => previous === "profile" ? null : "profile")} aria-expanded={openSection === "profile"} aria-controls="settings-profile" id="settings-heading-profile" className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-[#E8E1D3]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#526B80] sm:gap-4 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#E3E8DB] text-[#53664C]"><UserRound size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#53664C]">01 / PROFILE</span>
            <span className="mt-1 block font-mono text-base font-medium text-ink sm:text-lg">Personal information</span>
            <span className="mt-1 block text-sm leading-5 text-[#66685F]">Edit your name and profile picture.</span>
          </span>
          <ChevronDown size={19} className={`shrink-0 text-[#53664C] transition-transform ${openSection === "profile" ? "rotate-180" : ""}`} />
        </button>
        <div id="settings-profile" role="region" aria-labelledby="settings-heading-profile" hidden={openSection !== "profile"} className="border-t border-line">
    <form onSubmit={handleSave} className="space-y-5 p-4 sm:p-6">
      <section>
        <div>
          {/* Personal information */}
          <div className="grid gap-6 border-b border-line pb-6 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profileName"
                className="mb-2 block font-mono text-sm text-ink"
              >
                Full name
              </label>
              <input
                id="profileName"
                type="text"
                maxLength={100}
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setSuccess("");
                }}
                placeholder="Enter your full name"
                className="w-full border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-sage"
              />
              <p className="mt-2 text-xs text-[#66685F]">
                Maximum 100 characters.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-mono text-sm text-ink">
                Email address
              </label>
              <input
                type="email"
                value={user?.email || ""}
                disabled
                className="w-full cursor-not-allowed border border-line bg-[#E8E1D3] px-4 py-3 text-sm text-[#66685F]"
              />
              <p className="mt-2 text-xs text-[#66685F]">
                Change your email in the account section below.
              </p>
            </div>
          </div>

          {/* Avatar selection */}
          <div className="pt-7">
            <div className="mb-5">
              <h3 className="font-mono text-sm text-ink">
                Profile picture
              </h3>
              <p className="mt-1 text-xs text-[#66685F]">
                Choose an avatar that represents you.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4 lg:grid-cols-8">
              {AVATARS.map((avatar) => {
                const Icon = avatar.icon;
                const selected = avatarUrl === avatar.id;

                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => {
                      setAvatarUrl(avatar.id);
                      setSuccess("");
                    }}
                    aria-label={`Choose ${avatar.label} avatar`}
                    aria-pressed={selected}
                    className={`flex flex-col items-center gap-2 border p-2 min-h-28 transition ${
                      selected
                        ? "border-sage bg-[#EDF3EE]"
                        : "border-line bg-white hover:border-sage hover:bg-paper"
                    }`}
                  >
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full ${avatar.color} ${avatar.foreground}`}
                    >
                      <Icon size={23} strokeWidth={1.6} />
                    </span>
                    <span className="text-[11px] font-medium text-ink">
                      {avatar.label}
                    </span>
                    {selected && (
                      <CheckCircle2 size={14} className="text-sage" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Profile feedback */}
      {error && (
        <p
          role="alert"
          className="border border-rose/40 bg-[#F1DFD7] p-4 text-sm text-[#9C4F4B]"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="flex items-center gap-2 border border-sage/30 bg-[#E3E8DB] p-4 text-sm text-sage"
        >
          <CheckCircle2 size={17} />
          {success}
        </p>
      )}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-[#66685F]">
          Your profile changes are saved to your account.
        </p>
        <button
          type="submit"
          disabled={saving || !hasChanges}
          className="inline-flex items-center justify-center gap-2 bg-sage px-6 py-3 font-mono text-xs text-white transition hover:bg-[#456D56] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          {saving ? "SAVING..." : "SAVE CHANGES"}
        </button>
      </div>
    </form>


        </div>
      </section>
      <section className="min-w-0 border border-line bg-[#FBF9F4]">
        <button type="button" onClick={() => setOpenSection(previous => previous === "password" ? null : "password")} aria-expanded={openSection === "password"} aria-controls="settings-password" id="settings-heading-password" className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-[#E8E1D3]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#526B80] sm:gap-4 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#E0E7EB] text-[#526B80]"><LockKeyhole size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#526B80]">02 / SECURITY</span>
            <span className="mt-1 block font-mono text-base font-medium text-ink sm:text-lg">Change password</span>
            <span className="mt-1 block text-sm leading-5 text-[#66685F]">Update your password to keep your account secure.</span>
          </span>
          <ChevronDown size={19} className={`shrink-0 text-[#526B80] transition-transform ${openSection === "password" ? "rotate-180" : ""}`} />
        </button>
        <div id="settings-password" role="region" aria-labelledby="settings-heading-password" hidden={openSection !== "password"} className="border-t border-line">
      <form onSubmit={handleChangePassword} className="space-y-5 p-5 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="currentPassword"
              className="mb-2 block font-mono text-sm text-ink"
            >
              Current password
            </label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="Enter your current password"
              className="w-full border border-line bg-paper px-4 py-3 text-sm outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-teal"
            />
          </div>

          <div>
            <label
              htmlFor="newPassword"
              className="mb-2 block font-mono text-sm text-ink"
            >
              New password
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 8 characters"
              className="w-full border border-line bg-paper px-4 py-3 text-sm outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-teal"
            />
            <p className="mt-2 text-xs text-[#66685F]">
              Use at least 8 characters.
            </p>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block font-mono text-sm text-ink"
            >
              Confirm new password
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Enter your new password again"
              className="w-full border border-line bg-paper px-4 py-3 text-sm outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-teal"
            />
          </div>
        </div>

        {passwordError && (
          <p
            role="alert"
            className="border border-rose/40 bg-[#F1DFD7] p-4 text-sm text-[#9C4F4B]"
          >
            {passwordError}
          </p>
        )}

        {passwordSuccess && (
          <p
            role="status"
            className="flex items-center gap-2 border border-sage/30 bg-[#E3E8DB] p-4 text-sm text-sage"
          >
            <CheckCircle2 size={17} />
            {passwordSuccess}
          </p>
        )}

        <div className="flex justify-end border-t border-line pt-5">
          <button
            type="submit"
            disabled={changingPassword}
            className="inline-flex items-center gap-2 bg-[#526B80] px-6 py-3 font-mono text-xs text-white transition hover:bg-[#40566A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {changingPassword && (
              <LoaderCircle size={16} className="animate-spin" />
            )}
            {changingPassword ? "UPDATING..." : "UPDATE PASSWORD"}
          </button>
        </div>
      </form>
      </div>
      </section>
      <section className="min-w-0 border border-line bg-[#FBF9F4]">
        <button type="button" onClick={() => setOpenSection(previous => previous === "email" ? null : "email")} aria-expanded={openSection === "email"} aria-controls="settings-email" id="settings-heading-email" className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-[#E8E1D3]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#526B80] sm:gap-4 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#DDD5E5] text-[#62546F]"><Mail size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#62546F]">03 / ACCOUNT</span>
            <span className="mt-1 block font-mono text-base font-medium text-ink sm:text-lg">Email address</span>
            <span className="mt-1 block text-sm leading-5 text-[#66685F]">Manage the email associated with your account.</span>
          </span>
          <ChevronDown size={19} className={`shrink-0 text-[#62546F] transition-transform ${openSection === "email" ? "rotate-180" : ""}`} />
        </button>
        <div id="settings-email" role="region" aria-labelledby="settings-heading-email" hidden={openSection !== "email"} className="border-t border-line">
      <div className="space-y-5 p-5 sm:p-7">
        <div>
          <label className="mb-2 block font-mono text-sm text-ink">
            Current email address
          </label>
          <div className="border border-line bg-paper px-4 py-3 text-sm text-[#66685F]">
            {user?.email || "No email available"}
          </div>
        </div>

        <form onSubmit={handleUpdateEmail} className="space-y-5">
          <div>
            <label
              htmlFor="newEmail"
              className="mb-2 block font-mono text-sm text-ink"
            >
              New email address
            </label>
            <input
              id="newEmail"
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              placeholder="Enter your new email address"
              className="w-full border border-line bg-paper px-4 py-3 text-sm outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-[#62546F]"
            />
          </div>

          {emailError && (
            <p
              role="alert"
              className="border border-rose/40 bg-[#F1DFD7] p-4 text-sm text-[#9C4F4B]"
            >
              {emailError}
            </p>
          )}

          {emailSuccess && (
            <p
              role="status"
              className="flex items-start gap-2 border border-sage/30 bg-[#E3E8DB] p-4 text-sm text-sage"
            >
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
              {emailSuccess}
            </p>
          )}

          <div className="flex justify-end border-t border-line pt-5">
            <button
              type="submit"
              disabled={updatingEmail}
              className="inline-flex items-center gap-2 bg-[#62546F] px-6 py-3 font-mono text-xs text-white transition hover:bg-[#51435E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {updatingEmail && (
                <LoaderCircle size={16} className="animate-spin" />
              )}
              {updatingEmail ? "SENDING..." : "UPDATE EMAIL"}
            </button>
          </div>
        </form>
      </div>
    </div>
      </section>
      <section className="min-w-0 border border-line bg-[#FBF9F4]">
        <button type="button" onClick={() => setOpenSection(previous => previous === "session" ? null : "session")} aria-expanded={openSection === "session"} aria-controls="settings-session" id="settings-heading-session" className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-[#E8E1D3]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#526B80] sm:gap-4 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#E8E1D3] text-[#66685F]"><LogOut size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#66685F]">04 / SESSION</span>
            <span className="mt-1 block font-mono text-base font-medium text-ink sm:text-lg">Sign out</span>
            <span className="mt-1 block text-sm leading-5 text-[#66685F]">Sign out of your account on this device.</span>
          </span>
          <ChevronDown size={19} className={`shrink-0 text-[#66685F] transition-transform ${openSection === "session" ? "rotate-180" : ""}`} />
        </button>
        <div id="settings-session" role="region" aria-labelledby="settings-heading-session" hidden={openSection !== "session"} className="border-t border-line">
<div className="flex justify-end p-5 sm:p-7">        <button
          type="button"
          onClick={handleSignOut}
          className="border border-line px-6 py-3 font-mono text-sm text-ink transition hover:border-rose hover:bg-[#F1DFD7] hover:text-[#9C4F4B]"
        >
          SIGN OUT
        </button>
      </div>
        </div>
      </section>
      <section className="min-w-0 border border-line bg-[#FBF9F4]">
        <button type="button" onClick={() => setOpenSection(previous => previous === "delete" ? null : "delete")} aria-expanded={openSection === "delete"} aria-controls="settings-delete" id="settings-heading-delete" className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-[#E8E1D3]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#526B80] sm:gap-4 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#F1DFD7] text-[#873F2D]"><Trash2 size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#873F2D]">05 / IRREVERSIBLE ACTION</span>
            <span className="mt-1 block font-mono text-base font-medium text-ink sm:text-lg">Delete account</span>
            <span className="mt-1 block text-sm leading-5 text-[#66685F]">Permanently remove your account and data.</span>
          </span>
          <ChevronDown size={19} className={`shrink-0 text-[#873F2D] transition-transform ${openSection === "delete" ? "rotate-180" : ""}`} />
        </button>
        <div id="settings-delete" role="region" aria-labelledby="settings-heading-delete" hidden={openSection !== "delete"} className="border-t border-line">
      <form onSubmit={handleDeleteAccount} className="space-y-5 p-5 sm:p-7">
        <p className="border-l-2 border-[#A45D45] bg-[#F1DFD7] p-4 text-sm leading-6 text-[#873F2D]">Permanently delete your PrepareWise account and all associated data, including your profile, learning progress, bookmarks, interview history and quiz results. This action cannot be undone.</p>
        <div>
          <label
            htmlFor="deletePassword"
            className="mb-2 block font-mono text-sm text-ink"
          >
            Current password
          </label>
          <input
            id="deletePassword"
            type="password"
            autoComplete="current-password"
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            placeholder="Enter your current password"
            className="w-full border border-line bg-white px-4 py-3 text-sm outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-rose"
          />
        </div>

        <div>
          <label
            htmlFor="deleteConfirmation"
            className="mb-2 block font-mono text-sm text-ink"
          >
            Type DELETE to confirm
          </label>
          <input
            id="deleteConfirmation"
            type="text"
            autoComplete="off"
            value={deleteConfirmation}
            onChange={(event) => setDeleteConfirmation(event.target.value)}
            placeholder="DELETE"
            className="w-full border border-line bg-white px-4 py-3 font-mono text-sm outline-none transition focus:outline-none focus:ring-2 focus:ring-[#526B80]/20 focus:border-rose"
          />
        </div>

        {deleteError && (
          <p
            role="alert"
            className="border border-rose/40 bg-[#F1DFD7] p-4 text-sm text-[#9C4F4B]"
          >
            {deleteError}
          </p>
        )}

        <div className="flex justify-end border-t border-rose/20 pt-5">
          <button
            type="submit"
            disabled={
              deletingAccount ||
              deleteConfirmation !== "DELETE" ||
              !deletePassword
            }
            className="inline-flex items-center gap-2 bg-[#A45D45] px-6 py-3 font-mono text-xs text-white transition hover:bg-[#873F2D] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {deletingAccount && (
              <LoaderCircle size={16} className="animate-spin" />
            )}
            {deletingAccount ? "DELETING ACCOUNT..." : "PERMANENTLY DELETE ACCOUNT"}
          </button>
        </div>
      </form>
    </div>
      </section>
    </div>
    <footer className="border-t border-line pt-5 text-center">
      <p className="font-mono text-[11px] uppercase tracking-widest text-[#66685F]">
        PREPAREWISE / YOUR SPACE, YOUR PROGRESS.
      </p>
    </footer>
  </div>
);

}
