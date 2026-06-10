import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, Check, Sparkles, BookOpen, Send, RefreshCw, AlertCircle } from "lucide-react";
import { GROUP_COLORS, GroupDetails } from "../types";

interface VoterViewProps {
  groups: GroupDetails[];
  voterId: string;
  appTitle: string;
  appSubtitle: string;
  appDescription: string;
  onVoteSubmitted: (ratings: Record<number, number>) => Promise<void>;
  existingRatings?: Record<number, number>;
}

export function VoterView({
  groups,
  voterId,
  appTitle,
  appSubtitle,
  appDescription,
  onVoteSubmitted,
  existingRatings = {},
}: VoterViewProps) {
  // Local state for live voting
  const [ratings, setRatings] = useState<Record<number, number>>(() => {
    // Fill initially with existing, or empty
    const initial: Record<number, number> = {};
    for (let i = 0; i < groups.length; i++) {
      initial[i] = existingRatings[i] || 0;
    }
    return initial;
  });

  const [hoveredStars, setHoveredStars] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Update local scores if base existingRatings loaded asynchronously
  useEffect(() => {
    if (existingRatings && Object.keys(existingRatings).length > 0) {
      const updated = { ...ratings };
      for (let i = 0; i < groups.length; i++) {
        if (existingRatings[i] !== undefined) {
          updated[i] = existingRatings[i];
        }
      }
      setRatings(updated);
    }
  }, [existingRatings, groups.length]);

  const handleSetRating = (groupIdx: number, rating: number) => {
    if (submitted) return; // Prevent edits if locked or already submitted (they can reset to edit)
    setRatings((prev) => ({
      ...prev,
      [groupIdx]: rating,
    }));
    setErrorMessage("");
  };

  const handleStarHover = (groupIdx: number, starNum: number) => {
    if (submitted) return;
    setHoveredStars((prev) => ({
      ...prev,
      [groupIdx]: starNum,
    }));
  };

  const handleStarLeave = (groupIdx: number) => {
    setHoveredStars((prev) => {
      const next = { ...prev };
      delete next[groupIdx];
      return next;
    });
  };

  const ratedCount = Object.values(ratings).filter((v) => (v as number) > 0).length;
  const isComplete = ratedCount === groups.length;

  const handleSubmit = async () => {
    if (ratedCount === 0) {
      setErrorMessage("Please rate at least one story before submitting!");
      return;
    }
    
    setSubmitting(true);
    setErrorMessage("");
    try {
      await onVoteSubmitted(ratings);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setErrorMessage("Could not connect to the voting server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleModify = () => {
    setSubmitted(false);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <AnimatePresence mode="wait">
        {!submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Elegant Header Card */}
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-6 border border-slate-100 shadow-xl shadow-slate-100/40 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#86CDBB] via-[#247eb1] to-[#e5554d]" />
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl bg-slate-55 flex items-center justify-center text-slate-700 bg-slate-50 border border-slate-100">
                  <BookOpen className="w-6 h-6 text-[#247eb1]" />
                </div>
                <div>
                  <h1 className="text-xl font-display font-bold text-slate-800">
                    {appTitle}
                  </h1>
                  <p className="text-xs font-sans text-slate-500 font-medium">
                    {appSubtitle}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-600 mt-2 font-sans">
                {appDescription}
              </p>

              {/* Progress Tracker */}
              <div className="mt-4 pt-4 border-t border-dashed border-slate-200">
                <div className="flex items-center justify-between mb-1.5 flex-row-reverse" dir="rtl">
                  <span className="text-xs font-sans text-slate-500 font-bold tracking-wider">
                    المجموعات التي قمت بتقييمها
                  </span>
                  <span className="text-sm font-semibold font-display text-slate-705">
                    تم تقييم {ratedCount} من {groups.length}
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#86CDBB] to-[#247eb1]"
                    initial={{ width: "0%" }}
                    animate={{ width: `${(ratedCount / groups.length) * 100}%` }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  />
                </div>
              </div>
            </div>

            {/* Message/Error Alert block */}
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3 bg-red-50 border border-red-200 text-red-700 font-sans font-medium text-xs rounded-xl flex items-center gap-2"
              >
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{errorMessage}</span>
              </motion.div>
            )}

            {/* List of 7 Story Cards with the designated color choices */}
            <div className="space-y-4">
              {groups.map((group, index) => {
                const groupColor = GROUP_COLORS[index] || "#247eb1";
                const userRating = ratings[index] || 0;
                const hoverRating = hoveredStars[index] || 0;
                const isSelected = userRating > 0;

                return (
                  <motion.div
                    key={index}
                    whileHover={{ y: -2 }}
                    className="bg-white rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/50 overflow-hidden relative flex flex-col md:flex-row md:items-center justify-between p-5 gap-4"
                  >
                    {/* Color badge left side */}
                    <div className="absolute top-0 left-0 bottom-0 w-2.5" style={{ backgroundColor: groupColor }} />
                    
                    <div className="pl-4 flex items-center gap-3">
                      {/* Photo Thumbnail or Emoji placeholder */}
                      <div className="shrink-0">
                        {group.photoUrl ? (
                          <img
                            src={group.photoUrl}
                            referrerPolicy="no-referrer"
                            alt={group.name}
                            className="w-14 h-14 object-cover rounded-xl border border-slate-105"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl bg-slate-50 border border-slate-100 shadow-inner">
                            {group.emoji || "✨"}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full text-white uppercase tracking-wider"
                            style={{ backgroundColor: groupColor }}
                          >
                            Group {index + 1}
                          </span>
                          {isSelected && (
                            <span className="flex items-center text-[#86CDBB] text-xs font-semibold">
                              <Check className="w-3.5 h-3.5 mr-0.5" /> Rated {userRating}/5
                            </span>
                          )}
                        </div>
                        <h3 className="font-display font-semibold text-slate-800 text-base mt-2">
                          {group.name || `Group ${index + 1} Oral Story`}
                        </h3>
                      </div>
                    </div>

                    {/* Interactive 5 star controls */}
                    <div className="pl-4 md:pl-0 flex items-center gap-1.5 self-start md:self-auto">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const isLighted = hoverRating > 0 ? star <= hoverRating : star <= userRating;
                        return (
                          <motion.button
                            type="button"
                            key={star}
                            onClick={() => handleSetRating(index, star)}
                            onMouseEnter={() => handleStarHover(index, star)}
                            onMouseLeave={() => handleStarLeave(index)}
                            whileTap={{ scale: 0.8 }}
                            className="p-1 focus:outline-none transition-colors duration-150"
                          >
                            <Star
                              fill={isLighted ? groupColor : "none"}
                              stroke={isLighted ? groupColor : "#CBD5E1"}
                              className={`w-8 h-8 transition-all ${
                                isLighted ? "scale-110 drop-shadow-sm animate-pulse-subtle" : "hover:scale-105"
                              }`}
                            />
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Submit Block */}
            <div className="bg-white/80 backdrop-blur-md border border-slate-100 shadow-lg px-4 py-4 rounded-xl flex flex-col sm:flex-row-reverse justify-between items-center gap-3" dir="rtl">
              <div className="text-center sm:text-right">
                <p className="text-xs font-semibold text-slate-500 font-sans">
                  حالة التقييم الحالي
                </p>
                <p className="text-sm text-slate-700 font-sans mt-0.5">
                  {isComplete
                    ? "✨ رائع! قمت بتقييم جميع المجموعات."
                    : `قمت بتقييم ${ratedCount} من ${groups.length} مجموعات. (يمكنك الإرسال الآن دون الحاجة لتقييم الجميع)`}
                </p>
              </div>

              <motion.button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || ratedCount === 0}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full sm:w-auto px-6 py-3 rounded-xl font-display font-bold text-sm tracking-wide shadow-md transition-all flex flex-row-reverse items-center justify-center gap-2 ${
                  ratedCount === 0
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                    : "bg-[#247eb1] hover:bg-[#247eb1]/95 text-white shadow-[#247eb1]/25 hover:shadow-lg"
                }`}
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                    جاري الإرسال...
                  </>
                ) : (
                  <>
                    <Send className="w-4.5 h-4.5" />
                    إرسال التقييمات
                  </>
                )}
              </motion.button>
            </div>
            
            <p className="text-center text-[10px] font-mono text-slate-400 tracking-tight">
              Anonymously voting with voter ID: <span className="underline">{voterId.substring(0, 10)}...</span>
            </p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="bg-white rounded-3xl border border-slate-100 p-8 shadow-2xl relative overflow-hidden text-center space-y-6"
          >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#86CDBB]" />
            <div className="mx-auto w-16 h-16 bg-[#86CDBB]/10 rounded-full flex items-center justify-center text-[#86CDBB] border border-[#86CDBB]/20 animate-bounce">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-display font-black text-slate-800 tracking-tight">
                شكرًا جزيلًا لتقييمكم!
              </h2>
              <p className="text-slate-500 font-sans text-sm max-w-sm mx-auto leading-relaxed" dir="rtl">
                تم إرسال تقييماتكم لمجموعات العرض القصصي بنجاح. يرجى الانتظار حتى يعرض مقدم الورشة النتائج النهائية على الشاشة!
              </p>
            </div>

            {/* Display receipt outline for verification */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 max-w-sm mx-auto text-right space-y-2 font-sans" dir="rtl">
              <p className="text-xs font-sans font-bold text-slate-400 uppercase tracking-widest text-center border-b border-dashed border-slate-200 pb-2">
                ملخص تقييمك
              </p>
              {groups.map((group, i) => (
                <div key={i} className="flex justify-between items-center text-xs text-slate-700 flex-row-reverse">
                  <span className="font-medium truncate max-w-[200px] flex items-center gap-1.5 flex-row-reverse">
                    <span>{group.emoji || "✨"}</span>
                    <span className="truncate">{group.name}</span>
                  </span>
                  {ratings[i] > 0 ? (
                    <div className="flex gap-1 items-center flex-row-reverse">
                      <Star fill="#f8cd71" stroke="#f8cd71" className="w-3.5 h-3.5 text-yellow-400" />
                      <span className="font-bold">{ratings[i]}</span>
                    </div>
                  ) : (
                    <span className="text-slate-400 font-medium text-[10px]">لم يتم التقييم</span>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleModify}
                className="text-xs font-sans font-bold text-[#247eb1] hover:underline flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
                dir="rtl"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                هل ترغب في تعديل درجات التقييم الخاصة بك؟ اضغط هنا
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
