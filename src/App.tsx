/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { VoterView } from "./components/VoterView";
import { PresenterView } from "./components/PresenterView";
import { ConfettiCanvas } from "./components/ConfettiCanvas";
import { StatusResponse, GROUP_COLORS, Vote, GroupDetails } from "./types";
import { Laptop, Vote as VoteIcon, Sparkles, Lock } from "lucide-react";

export default function App() {
  // Roles: "voter" (student) or "presenter" (projector / dashboard)
  const [role, setRole] = useState<"voter" | "presenter">(() => {
    const params = new URLSearchParams(window.location.search);
    const roleParam = params.get("role");
    if (roleParam === "presenter" || roleParam === "admin") {
      return "presenter";
    }
    return "voter";
  });

  const [presenterAuth, setPresenterAuth] = useState<boolean>(false);

  // Persistent Voter Identifer
  const [voterId] = useState<string>(() => {
    const existing = localStorage.getItem("gss_voter_id");
    if (existing) return existing;
    const fresh = "voter_" + Math.random().toString(36).substring(2, 11) + Date.now().toString(36).substring(4, 8);
    localStorage.setItem("gss_voter_id", fresh);
    return fresh;
  });

  // Real-time server states
  const [groups, setGroups] = useState<GroupDetails[]>([
    { name: "المجموعة 1", emoji: "✨", photoUrl: "" },
    { name: "المجموعة 2", emoji: "🚀", photoUrl: "" },
    { name: "المجموعة 3", emoji: "🤝", photoUrl: "" },
    { name: "المجموعة 4", emoji: "📚", photoUrl: "" },
    { name: "المجموعة 5", emoji: "🧭", photoUrl: "" },
    { name: "المجموعة 6", emoji: "🏆", photoUrl: "" },
    { name: "المجموعة 7", emoji: "🌱", photoUrl: "" }
  ]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [revealState, setRevealState] = useState(false);
  const [appTitle, setAppTitle] = useState<string>("ورشة سحر القصة - تقييم المجموعات");
  const [appSubtitle, setAppSubtitle] = useState<string>("علّم لأجل قطر — تقييم قصص المجموعات");
  const [appDescription, setAppDescription] = useState<string>(" يرجى تقييم العرض القصصي لكل مجموعة من نجمة واحدة إلى 5 نجوم بناءً على الإبداع في استخدام عنصر التشويق.");
  const [initialLoading, setInitialLoading] = useState(true);

  // Sync role parameters to URL for nice shareable links
  const handleRoleChange = (selected: "voter" | "presenter") => {
    setRole(selected);
    setPresenterAuth(false);
    const newParams = new URLSearchParams(window.location.search);
    if (selected === "presenter") {
      newParams.set("role", "presenter");
    } else {
      newParams.delete("role");
    }
    const newPath = newParams.toString()
      ? `${window.location.pathname}?${newParams.toString()}`
      : window.location.pathname;
    window.history.replaceState({}, "", newPath);
  };

  // Poll status from express REST API
  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/status");
      if (!res.ok) throw new Error("Status API fetch bad response");
      const data: StatusResponse = await res.json();
      if (data.groups) setGroups(data.groups);
      setVotes(data.votes);
      setRevealState(data.revealState);
      if (data.appTitle) setAppTitle(data.appTitle);
      if (data.appSubtitle) setAppSubtitle(data.appSubtitle);
      if (data.appDescription) setAppDescription(data.appDescription);
    } catch (err) {
      console.warn("[App] Could not fetch status:", err);
    } finally {
      setInitialLoading(false);
    }
  };

  // Set up periodic polling depending on current active view
  useEffect(() => {
    fetchStatus();

    // Poll frequently for the presenter to see student votes in real time
    // Poll less frequently for the student voters
    const intervalTime = role === "presenter" ? 1500 : 4000;
    const timer = setInterval(fetchStatus, intervalTime);

    return () => clearInterval(timer);
  }, [role]);

  // Handle client-side vote submissions
  const handleVoteSubmitted = async (ratings: Record<number, number>) => {
    const response = await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voterId, ratings }),
    });
    if (!response.ok) {
      throw new Error("Failed to submit votes");
    }
    // Refresh instantly
    await fetchStatus();
  };

  // Helper for updating group custom details (names, emojis, and photo URLs)
  const handleUpdateGroups = async (updatedGroups: GroupDetails[]) => {
    const response = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groups: updatedGroups }),
    });
    if (!response.ok) {
      throw new Error("Failed to update group configurations");
    }
    await fetchStatus();
  };

  // Helper to save general config
  const handleUpdateConfig = async (title: string, subtitle: string, description: string) => {
    const response = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, subtitle, description }),
    });
    if (!response.ok) {
      throw new Error("Failed to update config");
    }
    await fetchStatus();
  };

  // Helper for toggle reveal mode (results countdown)
  const handleUpdateReveal = async (reveal: boolean) => {
    const response = await fetch("/api/reveal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reveal }),
    });
    if (!response.ok) {
      throw new Error("Failed to update reveal value");
    }
    await fetchStatus();
  };

  // Helper for wiping current ratings
  const handleResetVotes = async () => {
    const response = await fetch("/api/reset", {
      method: "POST"
    });
    if (!response.ok) {
      throw new Error("Failed to clear votes");
    }
    await fetchStatus();
  };

  // Extract initial ratings of this specific voter to pre-populate inputs if they refresh
  const myCurrentVote = votes.find((v) => v.voterId === voterId);
  const myCurrentRatings = myCurrentVote ? myCurrentVote.ratings : {};

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans relative overflow-x-hidden">
      
      {/* 1. Brand Showcase Palette Ribbons */}
      <div className="absolute top-0 left-0 right-0 h-2 flex z-30">
        {groups.map((_, i) => (
          <div key={i} className="flex-1 h-full" style={{ backgroundColor: GROUP_COLORS[i] || "#247eb1" }} />
        ))}
      </div>

      {/* 2. Mode Sticky Navigation header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 items-center mr-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#86CDBB]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#247eb1]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#934798]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#f8cd71]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#f69c7a]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#e5554d]" />
            </div>
            <span className="text-sm font-display font-black tracking-tight text-slate-700 hidden sm:inline">
              StoryScorer
            </span>
          </div>

          {/* Interactive Role Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200">
            <button
              onClick={() => handleRoleChange("voter")}
              className={`px-4 py-1.5 rounded-lg text-xs font-display font-medium tracking-wide transition-all flex items-center gap-1.5 ${
                role === "voter"
                  ? "bg-white text-slate-800 shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <VoteIcon className="w-3.5 h-3.5" />
              Rating Screen
            </button>
            <button
              onClick={() => handleRoleChange("presenter")}
              className={`px-4 py-1.5 rounded-lg text-xs font-display font-medium tracking-wide transition-all flex items-center gap-1.5 ${
                role === "presenter"
                  ? "bg-white text-slate-800 shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              Presenter Screen
            </button>
          </div>

          <div className="text-right text-[10px] text-slate-400 font-mono hidden sm:block">
            Teach for Qatar 🇶🇦
          </div>
        </div>
      </div>

      {/* 3. Primary Content Wrapper */}
      <main className="pb-16 pt-4">
        {initialLoading ? (
          <div className="flex flex-col items-center justify-center p-24 text-slate-400 space-y-2">
            <div className="w-8 h-8 rounded-full border-2 border-indigo-250 border-t-[#247eb1] animate-spin" />
            <span className="text-xs font-mono font-medium tracking-wide">Syncing state...</span>
          </div>
        ) : role === "presenter" ? (
          !presenterAuth ? (
            <PresenterAuthForm onPassed={() => {
              setPresenterAuth(true);
            }} />
          ) : (
            <PresenterView
              groups={groups}
              votes={votes}
              revealState={revealState}
              appTitle={appTitle}
              appSubtitle={appSubtitle}
              appDescription={appDescription}
              onUpdateGroups={handleUpdateGroups}
              onUpdateReveal={handleUpdateReveal}
              onResetVotes={handleResetVotes}
              onUpdateConfig={handleUpdateConfig}
            />
          )
        ) : (
          <VoterView
            groups={groups}
            voterId={voterId}
            appTitle={appTitle}
            appSubtitle={appSubtitle}
            appDescription={appDescription}
            onVoteSubmitted={handleVoteSubmitted}
            existingRatings={myCurrentRatings}
          />
        )}
      </main>

      {/* 4. Beautiful Celebration Confetti Effect */}
      <ConfettiCanvas active={revealState && role === "presenter" && presenterAuth} />
    </div>
  );
}

function PresenterAuthForm({ onPassed }: { onPassed: () => void }) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === "2222") {
      onPassed();
    } else {
      setError("رمز المرور غير صحيح! يرجى المحاولة مرة أخرى.");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12" dir="rtl">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl overflow-hidden p-8 text-center space-y-6 relative">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-[#247eb1]" />
        
        <div className="mx-auto w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center text-[#247eb1] shadow-inner mb-2 border border-slate-100">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-display font-black text-slate-800">
            لوحة العرض والتحكم
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
            هذه الصفحة مخصصة لعرض النتائج بورشة العمل وإمكانية تعديل المجموعات. يرجى إدخال رمز المرور للمتابعة.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              value={passcode}
              onChange={(e) => {
                setError("");
                const val = e.target.value.replace(/\D/g, "");
                setPasscode(val);
                if (val === "2222") {
                  onPassed();
                }
              }}
              placeholder="••••"
              className="w-40 text-center tracking-[0.5em] text-2xl font-mono font-black select-all px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#247eb1] focus:border-[#247eb1] bg-slate-50 text-slate-800"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-rose-500 text-xs font-sans font-semibold animate-pulse">
              ⚠️ {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-[#247eb1] text-white rounded-2xl font-display text-sm font-bold shadow-md hover:bg-[#1a628b] transition active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#247eb1] focus:ring-offset-2"
          >
            تأكيد الدخول
          </button>
        </form>
      </div>
    </div>
  );
}
