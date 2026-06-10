import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Crown,
  QrCode,
  Users,
  Play,
  RotateCcw,
  Sparkles,
  Clipboard,
  Check,
  ChevronDown,
  Edit2,
  X,
  Plus,
  Star
} from "lucide-react";
import { GROUP_COLORS, Vote, GroupDetails } from "../types";

interface PresenterViewProps {
  groups: GroupDetails[];
  votes: Vote[];
  revealState: boolean;
  appTitle: string;
  appSubtitle: string;
  appDescription: string;
  onUpdateGroups: (groups: GroupDetails[]) => Promise<void>;
  onUpdateReveal: (reveal: boolean) => Promise<void>;
  onResetVotes: () => Promise<void>;
  onUpdateConfig: (title: string, subtitle: string, description: string) => Promise<void>;
}

export function PresenterView({
  groups,
  votes,
  revealState,
  appTitle,
  appSubtitle,
  appDescription,
  onUpdateGroups,
  onUpdateReveal,
  onResetVotes,
  onUpdateConfig
}: PresenterViewProps) {
  // URLs for voter scanning
  const joinUrl = window.location.origin;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(joinUrl)}`;

  // UI state
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [editingStories, setEditingStories] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [tempGroups, setTempGroups] = useState<GroupDetails[]>([...groups]);
  const [tempAppTitle, setTempAppTitle] = useState(appTitle);
  const [tempAppSubtitle, setTempAppSubtitle] = useState(appSubtitle);
  const [tempAppDescription, setTempAppDescription] = useState(appDescription);

  // Countdown states
  const [isCounting, setIsCounting] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [countdownTriggeredOnce, setCountdownTriggeredOnce] = useState(false);

  // Sync state edit form changes ONLY when not actively editing
  useEffect(() => {
    if (!editingStories) {
      setTempGroups([...groups]);
    }
  }, [groups, editingStories]);

  useEffect(() => {
    if (!editingStories) {
      setTempAppTitle(appTitle);
      setTempAppSubtitle(appSubtitle);
      setTempAppDescription(appDescription);
    }
  }, [appTitle, appSubtitle, appDescription, editingStories]);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Compute stats for the groups
  const groupStats = Array.from({ length: groups.length }, (_, index) => {
    const group = groups[index] || { name: `المجموعة ${index + 1}`, emoji: "✨", photoUrl: "" };
    const ratingsForGroup = votes
      .map((v) => v.ratings[index])
      .filter((r) => r !== undefined && r > 0);

    const avRating =
      ratingsForGroup.length > 0
        ? ratingsForGroup.reduce((a, b) => a + b, 0) / ratingsForGroup.length
        : 0;

    return {
      index,
      name: group.name,
      emoji: group.emoji,
      photoUrl: group.photoUrl,
      color: GROUP_COLORS[index] || "#247eb1",
      avgScore: avRating,
      totalVotes: ratingsForGroup.length,
      ratings: ratingsForGroup,
    };
  });

  // Podium sorting: Filter only items with votes, sort desc by average score
  const activeStatsCount = groupStats.filter((g) => g.totalVotes > 0).length;
  
  const sortedPodium = [...groupStats].sort((a, b) => {
    if (b.avgScore !== a.avgScore) {
      return b.avgScore - a.avgScore;
    }
    // tie-breaker: vote count
    return b.totalVotes - a.totalVotes;
  });

  const winner = activeStatsCount > 0 ? sortedPodium[0] : null;
  const second = activeStatsCount > 1 ? sortedPodium[1] : null;
  const third = activeStatsCount > 2 ? sortedPodium[2] : null;

  // Handles the reveal trigger with the requested 3, 2, 1 countdown
  const handleStartRevealSequence = () => {
    if (votes.length === 0) {
      // Allow reveal even if 0 votes for testing, but let's notify
    }
    setIsCounting(true);
    setCountdown(3);
    setCountdownTriggeredOnce(true);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsCounting(false);
          // Officially update revealState in the database
          onUpdateReveal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSaveStories = async () => {
    try {
      await onUpdateGroups(tempGroups);
      await onUpdateConfig(tempAppTitle, tempAppSubtitle, tempAppDescription);
      setEditingStories(false);
    } catch (err) {
      alert("Error saving setup properties. Please try again.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      {/* 1. Header & Controls Card */}
      <div className="bg-white/95 rounded-3xl p-6 border border-slate-100 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#86CDBB] via-[#247eb1] via-[#934798] to-[#e5554d]" />
        
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-[#247eb1] rounded-2xl border border-indigo-100 animate-pulse-subtle">
              <Users className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-display font-extrabold text-slate-800">
                  Presenter Dashboard
                </h1>
                <span className="px-2.5 py-0.5 text-[11px] font-mono font-bold bg-[#247eb1]/10 text-[#247eb1] rounded-full uppercase tracking-wider">
                  Live
                </span>
              </div>
              <p className="text-slate-500 font-sans text-sm mt-1">
                Display this screen to the class. Let students scan the QR code to score group oral stories.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => {
                setTempGroups([...groups]);
                setTempAppTitle(appTitle);
                setTempAppSubtitle(appSubtitle);
                setTempAppDescription(appDescription);
                setEditingStories(true);
              }}
              className="px-4 py-2 border border-slate-200 hover:border-slate-300 text-slate-600 rounded-xl hover:bg-slate-50 transition font-display text-xs font-bold flex items-center gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Customize Lesson & Stories
            </button>
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="px-4 py-2 border border-red-200 hover:bg-red-50 text-red-600 rounded-xl transition font-display text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              إعادة ضبط التصويت
            </button>
          </div>
        </div>

        {/* Real-Time Voter Feed Monitor */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-dashed border-slate-200">
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-[10px] font-mono text-slate-400 font-semibold uppercase tracking-wider">Total Responses Received</p>
              <p className="text-3xl font-display font-black text-slate-800 tracking-tight mt-0.5">{votes.length}</p>
            </div>
            <div className="w-10 h-10 bg-[#247eb1]/10 rounded-xl flex items-center justify-center text-[#247eb1] font-bold">
              {votes.length > 0 ? "👥" : "⏳"}
            </div>
          </div>

          {/* Invitation QR Helper link directly */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center justify-between sm:col-span-2">
            <div className="voter-invite-desc truncate">
              <p className="text-[10px] font-mono text-slate-400 font-semibold uppercase tracking-wider">Voter Access Address</p>
              <p className="text-xs font-mono text-[#247eb1] font-bold truncate mt-1">{joinUrl}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={handleCopyUrl}
                className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition duration-150 text-slate-600 flex items-center gap-1"
                title="Copy voting address"
              >
                {copied ? <Check className="w-4 h-4 text-[#86CDBB]" /> : <Clipboard className="w-4 h-4" />}
                <span className="text-xs font-sans font-bold hidden md:inline">{copied ? "Copied" : "Copy inline"}</span>
              </button>
              <button
                onClick={() => setShowQrModal(true)}
                className="px-3.5 py-2.5 bg-[#247eb1] hover:bg-[#247eb1]/95 text-white rounded-xl shadow-md shadow-[#247eb1]/15 transition flex items-center gap-1.5 text-xs font-display font-medium"
              >
                <QrCode className="w-4 h-4" />
                Show QR Code
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Area (Reveal Mode Selector) */}
      <AnimatePresence mode="wait">
        {isCounting ? (
          /* THE DYNAMIC COUNTDOWN ROUTE (3, 2, 1) */
          <motion.div
            key="countdown"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            className="bg-slate-900 text-white rounded-3xl p-16 flex flex-col items-center justify-center text-center space-y-6 shadow-2xl relative overflow-hidden min-h-[450px]"
          >
            {/* Suspense stars and sparkles in background */}
            <div className="absolute top-10 left-10 text-white/10 animate-float-slow"><Sparkles className="w-12 h-12" /></div>
            <div className="absolute bottom-10 right-10 text-white/10 animate-float-fast"><Star className="w-16 h-16" /></div>

            <p className="text-amber-400 font-mono font-bold tracking-widest text-xs uppercase">
              Stand by! Aggregating group story rates...
            </p>

            <motion.div
              key={countdown}
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 15 }}
              className="text-8xl md:text-9xl font-display font-black tracking-tighter"
              style={{
                color:
                  countdown === 3
                    ? "#e5554d" // Warm Red
                    : countdown === 2
                    ? "#f8cd71" // Yellow
                    : "#86CDBB", // Mint Teal
              }}
            >
              {countdown}
            </motion.div>

            <p className="text-sm font-sans text-slate-400 font-medium max-w-xs">
              Prepare for the celebration! The rankings are about to explode.
            </p>
          </motion.div>
        ) : !revealState ? (
          /* NOT YET REVEALED ACCESS SCREEN */
          <motion.div
            key="unrevealed"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {/* Left side: QR Block display */}
            <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-xl flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-3 bg-[#247eb1]/5 rounded-2xl border border-[#247eb1]/10">
                <QrCode className="w-12 h-12 text-[#247eb1]" />
              </div>
              <h2 className="text-lg font-display font-extrabold text-slate-800">
                Audience Access Barcode
              </h2>
              <p className="text-xs font-sans text-slate-500 max-w-xs leading-relaxed">
                Aim phone camera at the QR code below to launch the scoring portal on your individual screens.
              </p>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150 relative">
                <img
                  src={qrCodeUrl}
                  referrerPolicy="no-referrer"
                  alt="Voter Access QR"
                  className="w-44 h-44 rounded-xl border border-white max-h-[176px]"
                />
              </div>

              <div className="text-[10px] font-mono bg-slate-100 px-3 py-1 text-slate-500 rounded-full font-bold">
                {joinUrl}
              </div>
            </div>

            {/* Right side: Standby Stats / Trigger reveal */}
            <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="inline-flex px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-mono font-bold rounded-full uppercase border border-amber-100">
                  ⌛ Awaiting Ratings Submission
                </div>
                <h2 className="text-xl font-display font-extrabold text-slate-800 leading-tight">
                  Ready to announce?
                </h2>
                <p className="text-sm font-sans text-slate-500 leading-relaxed">
                  Present your stories. Once all groups conclude their presentations and the audience completes scoring, tap the button to initiate the timer reveal.
                </p>

                {/* Submissions counter */}
                <div className="border border-indigo-100/50 bg-[#247eb1]/5 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 font-sans">Current status:</span>
                    <p className="text-sm font-bold text-[#247eb1] font-display">
                      {votes.length === 0
                        ? "0 user submissions recorded. Cast ratings to populate!"
                        : `✅ ${votes.length} students have cast ratings`}
                    </p>
                  </div>
                  <div className="h-2 w-2 rounded-full bg-[#86CDBB] animate-ping" />
                </div>
              </div>

              <motion.button
                type="button"
                onClick={handleStartRevealSequence}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#247eb1] to-[#934798] hover:from-[#247eb1]/95 hover:to-[#934798]/95 text-white font-display font-black text-base shadow-xl shadow-[#247eb1]/25 flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                Reveal Final Scores (3, 2, 1)
              </motion.button>
            </div>
          </motion.div>
        ) : (
          /* REVEALED CELEBRATION MODE (Leaderboard podium & Detail scores) */
          <motion.div
            key="revealed"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
          >
            {/* The Celebration Banner */}
            <div className="relative overflow-hidden bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl p-8 text-white space-y-4 shadow-xl">
              <div className="absolute top-0 right-0 h-44 w-1/2 opacity-25 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-yellow-300 via-pink-400 to-transparent pointer-events-none" />
              
              <div className="flex items-center gap-3">
                <div className="inline-flex p-2 bg-yellow-400/20 text-yellow-300 rounded-xl border border-yellow-400/30">
                  <Crown className="w-6 h-6 animate-bounce" />
                </div>
                <h2 className="text-xl md:text-2xl font-display font-black tracking-tight uppercase">
                  🎊 Oral Story Rankings Announced! 🎊
                </h2>
              </div>
              <p className="text-slate-300 font-sans text-sm max-w-xl">
                Fantastic presentation! Let's celebrate all the groups for sharing beautiful stories and educational lessons. Here are the average viewer scores.
              </p>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => onUpdateReveal(false)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl transition font-display text-xs font-bold"
                >
                  ↩️ Hide Rankings & Go Back
                </button>
              </div>
            </div>

            {/* A. Dynamic Celebratory Podium for Top 3 groups (if votes exist) */}
            {activeStatsCount > 0 ? (
              <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-xl space-y-6">
                <h3 className="text-center font-display font-black text-slate-800 text-lg flex items-center justify-center gap-2">
                  🏆 The Storytelling Podium
                </h3>

                {/* Grid container representing podium heights visually */}
                <div className="grid grid-cols-3 items-end gap-3 md:gap-6 max-w-md mx-auto pt-16 min-h-[220px]">
                  
                  {/* 2nd Place: Silver (Left) */}
                  <div className="flex flex-col items-center">
                    {second ? (
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="text-center w-full space-y-1"
                      >
                        <span className="text-xs font-mono font-bold text-slate-400">2nd Place</span>
                        <div
                          className="mx-auto w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm relative"
                          style={{ backgroundColor: second.color }}
                        >
                          {second.photoUrl ? (
                            <img
                              src={second.photoUrl}
                              referrerPolicy="no-referrer"
                              alt={second.name}
                              className="w-full h-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-xl">{second.emoji || "✨"}</span>
                          )}
                          <span className="absolute -bottom-1 -right-1 bg-white shadow-sm border border-slate-200 rounded-full w-5 h-5 flex items-center justify-center text-[10px]">🥈</span>
                        </div>
                        <p className="text-xs font-display font-bold text-slate-700 truncate max-w-[90px] mx-auto">
                          {second.name.substring(0, 15)}
                        </p>
                        <p className="text-sm font-black text-slate-800 font-mono">
                          {second.avgScore.toFixed(1)}★
                        </p>
                      </motion.div>
                    ) : (
                      <div className="h-10 opacity-0" />
                    )}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 90 }}
                      className="bg-slate-200/80 w-full rounded-t-xl mt-3 flex items-center justify-center text-slate-500 font-mono font-extrabold text-sm border-t-2 border-slate-300"
                    >
                      #2
                    </motion.div>
                  </div>

                  {/* 1st Place: Gold (Middle - Tallest) */}
                  <div className="flex flex-col items-center">
                    {winner ? (
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-center w-full space-y-1 relative"
                      >
                        {/* Little Crown positioned slightly above */}
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 text-yellow-500 animate-bounce">
                          <Crown className="w-6 h-6 fill-amber-400 stroke-amber-600" />
                        </div>
                        <span className="text-xs font-mono font-bold text-amber-500">Winner</span>
                        <div
                          className="mx-auto w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-base shadow-md relative"
                          style={{ backgroundColor: winner.color }}
                        >
                          {winner.photoUrl ? (
                            <img
                              src={winner.photoUrl}
                              referrerPolicy="no-referrer"
                              alt={winner.name}
                              className="w-full h-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-2xl">{winner.emoji || "✨"}</span>
                          )}
                          <span className="absolute -bottom-1 -right-1 bg-white shadow-sm border border-slate-200 rounded-full w-6 h-6 flex items-center justify-center text-xs">🥇</span>
                        </div>
                        <p className="text-xs font-display font-black text-slate-800 truncate max-w-[100px] mx-auto">
                          {winner.name.substring(0, 15)}
                        </p>
                        <p className="text-base font-black text-[#247eb1] font-mono">
                          {winner.avgScore.toFixed(1)}★
                        </p>
                      </motion.div>
                    ) : null}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 130 }}
                      className="bg-amber-100 w-full rounded-t-xl mt-3 flex items-center justify-center text-amber-700 font-mono font-black text-base border-t-4 border-amber-400 relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-transparent to-amber-200/40 pointer-events-none" />
                      #1
                    </motion.div>
                  </div>

                  {/* 3rd Place: Bronze (Right) */}
                  <div className="flex flex-col items-center">
                    {third ? (
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="text-center w-full space-y-1 relative"
                      >
                        <span className="text-xs font-mono font-bold text-amber-800/60">3rd Place</span>
                        <div
                          className="mx-auto w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm relative"
                          style={{ backgroundColor: third.color }}
                        >
                          {third.photoUrl ? (
                            <img
                              src={third.photoUrl}
                              referrerPolicy="no-referrer"
                              alt={third.name}
                              className="w-full h-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-xl">{third.emoji || "✨"}</span>
                          )}
                          <span className="absolute -bottom-1 -right-1 bg-white shadow-sm border border-slate-200 rounded-full w-5 h-5 flex items-center justify-center text-[10px]">🥉</span>
                        </div>
                        <p className="text-xs font-display font-bold text-slate-700 truncate max-w-[90px] mx-auto">
                          {third.name.substring(0, 15)}
                        </p>
                        <p className="text-sm font-black text-slate-800 font-mono">
                          {third.avgScore.toFixed(1)}★
                        </p>
                      </motion.div>
                    ) : (
                      <div className="h-10 opacity-0" />
                    )}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 60 }}
                      className="bg-orange-100/60 w-full rounded-t-xl mt-3 flex items-center justify-center text-orange-700 font-mono font-bold text-xs border-t-2 border-orange-300"
                    >
                      #3
                    </motion.div>
                  </div>

                </div>
              </div>
            ) : null}

            {/* B. Detailed Group score items */}
            <div className="space-y-4">
              <h3 className="font-display font-extrabold text-slate-800 text-base">
                All Presentations Summary ({activeStatsCount === 0 ? "No votes yet" : "Detailed score boards"})
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {groupStats.map((stat, i) => {
                  return (
                    <motion.div
                      key={stat.index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm flex items-center justify-between gap-4 relative overflow-hidden"
                    >
                      {/* Left border strip */}
                      <div className="absolute top-0 left-0 bottom-0 w-2" style={{ backgroundColor: stat.color }} />

                      <div className="pl-3 flex items-center gap-3 min-w-0 flex-1">
                        {/* Group representation */}
                        <div className="shrink-0">
                          {stat.photoUrl ? (
                            <img
                              src={stat.photoUrl}
                              referrerPolicy="no-referrer"
                              alt={stat.name}
                              className="w-12 h-12 object-cover rounded-xl border border-slate-200"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-slate-50 border border-slate-100 shadow-inner">
                              {stat.emoji || "✨"}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1 min-w-0 flex-1">
                          <span
                            className="text-[9px] font-mono font-bold text-white px-2 py-0.5 rounded-full uppercase tracking-wider"
                            style={{ backgroundColor: stat.color }}
                          >
                            Group {stat.index + 1}
                          </span>
                          <h4 className="font-display font-extrabold text-slate-800 text-sm truncate mt-1">
                            {stat.name}
                          </h4>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-mono font-black text-slate-700">
                              {stat.avgScore.toFixed(1)} / 5.0
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              ({stat.totalVotes} rating{stat.totalVotes === 1 ? "" : "s"})
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Display visual rating stars bars or averages on right */}
                      <div className="shrink-0 text-right">
                        <div className="h-10 w-16 bg-slate-50 border border-slate-100 rounded-xl flex flex-col items-center justify-center font-mono font-extrabold text-[#247eb1] text-base">
                          <span>{stat.avgScore > 0 ? stat.avgScore.toFixed(1) : "-"}</span>
                          <span className="text-[8px] uppercase text-slate-400 tracking-wider">Rating</span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Popups/Modals */}
      {/* A. QR Modal */}
      {showQrModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 border border-slate-100 shadow-2xl relative text-center space-y-4"
          >
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-display font-bold text-slate-800">
              Score Entry Access Code
            </h3>
            <p className="text-xs text-slate-500 font-sans">
              Display this clearly to your audience or class so they can immediately begin scoring with their smart devices.
            </p>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <img
                src={qrCodeUrl}
                referrerPolicy="no-referrer"
                alt="QR Code"
                className="w-56 h-56 mx-auto rounded-xl border border-white max-h-[224px]"
              />
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-center justify-between text-left">
              <span className="text-xs font-mono text-slate-600 truncate mr-2">{joinUrl}</span>
              <button
                onClick={handleCopyUrl}
                className="text-[10px] font-mono bg-indigo-50 border border-indigo-100 uppercase tracking-wider text-[#247eb1] px-2.5 py-1 rounded-md font-bold shrink-0 hover:bg-indigo-100 transition"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* B. Edit Story Titles modal */}
      {editingStories && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl max-w-lg w-full p-6 border border-slate-100 shadow-2xl relative my-8 space-y-4 shadow-slate-900/40"
          >
            <div className="flex justify-between items-center pb-3 border-b border-dashed border-slate-200">
              <h3 className="text-lg font-display font-extrabold text-slate-850 text-slate-800">
                Customize Lesson & Stories setup
              </h3>
              <button
                onClick={() => setEditingStories(false)}
                className="text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
              {/* General Lesson Section */}
              <div className="space-y-3 bg-slate-50/50 p-3.5 rounded-2xl border border-slate-100">
                <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                  Lesson Branding & Header
                </h4>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-sans font-bold text-slate-500 uppercase tracking-tight">Lesson Title</label>
                  <input
                    type="text"
                    value={tempAppTitle}
                    onChange={(e) => setTempAppTitle(e.target.value)}
                    placeholder="e.g. Group Story Scoring"
                    className="w-full text-slate-800 text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#247eb1] focus:border-[#247eb1]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-sans font-bold text-slate-500 uppercase tracking-tight">Subtitle / Creator</label>
                  <input
                    type="text"
                    value={tempAppSubtitle}
                    onChange={(e) => setTempAppSubtitle(e.target.value)}
                    placeholder="e.g. Teach for Qatar — Interactive Lesson Presentation"
                    className="w-full text-slate-800 text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#247eb1] focus:border-[#247eb1]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-sans font-bold text-slate-500 uppercase tracking-tight">Instruction guidelines for students</label>
                  <textarea
                    rows={2}
                    value={tempAppDescription}
                    onChange={(e) => setTempAppDescription(e.target.value)}
                    placeholder="Welcome message or instructions for voting..."
                    className="w-full text-slate-800 text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#247eb1] focus:border-[#247eb1] resize-none"
                  />
                </div>
              </div>

              {/* Group Count configuration */}
              <div className="space-y-3 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 mt-4">
                <div className="flex justify-between items-center flex-row-reverse" dir="rtl">
                  <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                    عدد المجموعات (من 2 إلى 10) / Group Count
                  </label>
                  <span className="text-xs font-bold font-mono text-[#247eb1] bg-white border border-slate-250 px-3 py-0.5 rounded-full select-none">
                    {tempGroups.length} مجموعات
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-1.5 justify-center pt-1.5">
                  {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                    const isSelected = tempGroups.length === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          if (num < tempGroups.length) {
                            setTempGroups(tempGroups.slice(0, num));
                          } else if (num > tempGroups.length) {
                            const extra = num - tempGroups.length;
                            const added = Array.from({ length: extra }, (_, i) => {
                              const groupNum = tempGroups.length + i + 1;
                              return {
                                name: `المجموعة ${groupNum}`,
                                emoji: "✨",
                                photoUrl: ""
                              };
                            });
                            setTempGroups([...tempGroups, ...added]);
                          }
                        }}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-black text-xs transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? "bg-[#247eb1] text-white shadow-md shadow-[#247eb1]/20 scale-105"
                            : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-400 font-sans text-center mt-1">
                  تغيير عدد المجموعات سيقوم بإظهار أو إخفاء حقول الإدخال في الأسفل تلقائياً.
                </p>
              </div>

              {/* Stories list section */}
              <div className="space-y-4 pt-4 border-t border-dashed border-slate-200">
                <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider pl-1 font-bold text-slate-650">
                  إعدادات المجموعات (الاسم، الرمز، ورابط الصورة)
                </h4>
                
                <div className="space-y-4">
                  {tempGroups.map((g, index) => {
                    const accentColor = GROUP_COLORS[index] || "#247eb1";
                    return (
                      <div key={index} className="bg-slate-50 p-3 rounded-2xl border border-slate-200/60 space-y-3 text-right" dir="rtl">
                        <div className="flex justify-between items-center flex-row-reverse">
                          <span
                            className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shrink-0"
                            style={{ backgroundColor: accentColor }}
                          >
                            Group {index + 1}
                          </span>
                          
                          {/* Live preview */}
                          {g.photoUrl && (
                            <img
                              src={g.photoUrl}
                              referrerPolicy="no-referrer"
                              alt="preview"
                              className="w-6 h-6 object-cover rounded-md border border-slate-200"
                            />
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-right">
                          {/* Emoji Input */}
                          <div className="sm:col-span-2">
                            <label className="text-[9px] font-sans font-bold text-slate-400 uppercase block mb-1">الرمز</label>
                            <input
                              type="text"
                              value={g.emoji}
                              onChange={(e) => {
                                const updated = [...tempGroups];
                                updated[index] = { ...g, emoji: e.target.value };
                                setTempGroups(updated);
                              }}
                              placeholder="✨"
                              className="w-full text-slate-800 text-center font-sans text-xs px-2 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#247eb1] text-center"
                            />
                          </div>

                          {/* Group Name Input */}
                          <div className="sm:col-span-6">
                            <label className="text-[9px] font-sans font-bold text-slate-400 uppercase block mb-1">اسم المجموعة / القصة</label>
                            <input
                              type="text"
                              value={g.name}
                              onChange={(e) => {
                                const updated = [...tempGroups];
                                updated[index] = { ...g, name: e.target.value };
                                setTempGroups(updated);
                              }}
                              placeholder={`Group ${index + 1} Title`}
                              className="w-full text-slate-800 font-sans text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#247eb1] text-right"
                            />
                          </div>

                          {/* Photo URL Input */}
                          <div className="sm:col-span-4">
                            <label className="text-[9px] font-sans font-bold text-slate-400 uppercase block mb-1 font-bold text-slate-650">رابط صورة المجموعة</label>
                            <input
                              type="text"
                              value={g.photoUrl || ""}
                              onChange={(e) => {
                                const updated = [...tempGroups];
                                updated[index] = { ...g, photoUrl: e.target.value };
                                setTempGroups(updated);
                              }}
                              placeholder="https://..."
                              className="w-full text-slate-800 font-sans text-[10px] px-2 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#247eb1] text-left"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-dashed border-slate-200">
              <button
                type="button"
                onClick={() => setEditingStories(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 font-sans text-xs rounded-xl hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveStories}
                className="px-4 py-2 bg-[#247eb1] hover:bg-[#247eb1]/95 text-white font-sans text-xs font-bold rounded-xl shadow-md transition"
              >
                Apply Names & Settings
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* C. Reset voting confirmation modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 border border-slate-100 shadow-2xl relative text-center space-y-4 shadow-slate-900/40"
          >
            <div className="mx-auto w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center border border-red-100">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-display font-extrabold text-[#e5554d]">
                إعادة ضبط التصويت؟
              </h3>
              <p className="text-xs text-slate-500 font-sans leading-relaxed">
                هل أنت متأكد من رغبتك في إعادة تعيين كافة التقييمات الحالية؟ لا يمكن التراجع عن هذا الإجراء بمجرد تأكيده.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="w-1/2 py-2.5 border border-slate-200 text-slate-600 font-sans text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await onResetVotes();
                    setShowResetConfirm(false);
                  } catch (err) {
                    alert("عذراً، حدث خطأ أثناء مسح الأصوات.");
                  }
                }}
                className="w-1/2 py-2.5 bg-red-600 hover:bg-red-700 text-white font-sans text-xs font-bold rounded-xl shadow-md shadow-red-200 transition cursor-pointer"
              >
                مسح الأصوات والبدء من جديد
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
