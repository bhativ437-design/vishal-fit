import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bot,
  CalendarPlus,
  Check,
  ClipboardCopy,
  ExternalLink,
  FileJson,
  Send,
  Sparkles,
  TrendingUp,
  Undo2,
} from 'lucide-react';
import { db } from '../../db/database';
import {
  CHATGPT_TEMPLATES,
  type ContextRangeKey,
  type ContextSectionKey,
  generatePersonalFitnessPrompt,
  parseValidatedModificationJson,
} from '../../utils/chatgptWorkflow';
import { runLocalSmartCoach } from '../../utils/coachEngine';
import {
  computeProgrammeEndDate,
  getDayOfWeekFromStr,
  getKolkataTodayStr,
} from '../../utils/date';
import {
  buildWeeklyIntelligentReview,
  generateNextMonthProgramme,
} from '../../utils/reviews';

type CoachSubTab = 'local' | 'chatgpt' | 'weekly' | 'next_month';

const QUICK_LOCAL_PROMPTS = [
  "Review today's workout",
  'I have only 30 minutes',
  'The machine is occupied',
  'Should I increase my weight?',
  'I missed yesterday',
  'Show my progress',
];

const ALL_SECTIONS: Array<[ContextSectionKey, string]> = [
  ['profile', 'Profile'],
  ['goals', 'Goals'],
  ['programme', 'Programme'],
  ['todayWorkout', "Today's Workout"],
  ['weeklySchedule', 'Weekly Split'],
  ['equipment', 'Confirmed Equipment'],
  ['preferences', 'Exercise Preferences'],
  ['recentPerformance', 'Recent Sets'],
  ['attendance', 'Attendance'],
  ['missedReasons', 'Missed Reasons'],
  ['cardioHistory', 'Cardio History'],
  ['weightWaist', 'Weight & Waist'],
  ['habits', 'Habits'],
  ['checkIns', 'Recovery Check-Ins'],
];

export const CoachView: React.FC = () => {
  const todayStr = getKolkataTodayStr();
  const todayDow = getDayOfWeekFromStr(todayStr);
  const [subTab, setSubTab] = useState<CoachSubTab>('local');
  const [query, setQuery] = useState('');

  const [selectedTplKey, setSelectedTplKey] = useState(CHATGPT_TEMPLATES[0]!.key);
  const [customQuestion, setCustomQuestion] = useState(
    CHATGPT_TEMPLATES[0]!.questionTemplate
  );
  const [selectedSections, setSelectedSections] = useState<ContextSectionKey[]>(
    CHATGPT_TEMPLATES[0]!.defaultSections
  );
  const [contextRange, setContextRange] = useState<ContextRangeKey>('30d');
  const [includeJsonInstr, setIncludeJsonInstr] = useState(true);
  const [showPrivacyPreview, setShowPrivacyPreview] = useState(true);
  const [copiedNotice, setCopiedNotice] = useState('');
  const [importJsonText, setImportJsonText] = useState('');
  const [importError, setImportError] = useState('');

  const profile = useLiveQuery(() => db.userProfiles.toCollection().first(), []);
  const settings = useLiveQuery(() => db.userSettings.toCollection().first(), []);
  const programmes = useLiveQuery(() => db.programmes.toArray(), []);
  const activeProgramme =
    programmes?.find((p) => p.id === settings?.activeProgrammeId) ?? programmes?.[0];
  const templates = useLiveQuery(
    () =>
      activeProgramme
        ? db.workoutTemplates.where('programmeId').equals(activeProgramme.id).toArray()
        : [],
    [activeProgramme?.id]
  );
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const equipment = useLiveQuery(() => db.equipment.toArray(), []);
  const preferences = useLiveQuery(() => db.exercisePreferences.toArray(), []);
  const alternatives = useLiveQuery(() => db.exerciseAlternatives.toArray(), []);
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const exerciseSessions = useLiveQuery(() => db.exerciseSessions.toArray(), []);
  const setLogs = useLiveQuery(() => db.setLogs.toArray(), []);
  const cardioLogs = useLiveQuery(() => db.cardioLogs.toArray(), []);
  const measurements = useLiveQuery(() => db.bodyMeasurements.orderBy('date').toArray(), []);
  const missedLogs = useLiveQuery(() => db.missedWorkoutLogs.toArray(), []);
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), []);
  const checkIns = useLiveQuery(() => db.dailyCheckIns.orderBy('date').toArray(), []);
  const prs = useLiveQuery(() => db.personalRecords.toArray(), []);
  const conversations = useLiveQuery(
    () => db.coachConversations.orderBy('createdAt').toArray(),
    []
  );
  const proposals = useLiveQuery(
    () => db.importedProposals.orderBy('createdAt').reverse().toArray(),
    []
  );

  const todayTemplate = useMemo(
    () => templates?.find((t) => t.dayOfWeek === todayDow),
    [templates, todayDow]
  );

  const handleAskLocalCoach = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const nowMs = nowDate.getTime();
    await db.coachConversations.put({
      id: `cc-u-${nowMs}`,
      role: 'user',
      message: text,
      createdAt: now,
      updatedAt: now,
    });

    const resp = runLocalSmartCoach(text, {
      todayTemplate,
      programme: activeProgramme,
      settings,
      exercises: exercises ?? [],
      equipment: equipment ?? [],
      preferences: preferences ?? [],
      alternatives: alternatives ?? [],
      sessions: sessions ?? [],
      setLogs: setLogs ?? [],
      measurements: measurements ?? [],
      missedLogs: missedLogs ?? [],
      prs: prs ?? [],
    });

    const replyTime = new Date(nowMs + 5).toISOString();
    await db.coachConversations.put({
      id: `cc-a-${nowMs + 1}`,
      role: 'coach',
      intent: resp.intent,
      message: resp.message,
      reasoning: resp.reasoning,
      handoffRecommended: resp.handoffRecommended,
      createdAt: replyTime,
      updatedAt: replyTime,
    });
    setQuery('');
  };

  const generatedPrompt = useMemo(
    () =>
      generatePersonalFitnessPrompt({
        question: customQuestion,
        selectedSections,
        range: contextRange,
        todayStr,
        includeJsonInstruction: includeJsonInstr,
        profile,
        programme: activeProgramme,
        todayTemplate,
        templates: templates ?? [],
        equipment: equipment ?? [],
        exercises: exercises ?? [],
        preferences: preferences ?? [],
        sessions: sessions ?? [],
        setLogs: setLogs ?? [],
        cardioLogs: cardioLogs ?? [],
        measurements: measurements ?? [],
        missedLogs: missedLogs ?? [],
        habitLogs: habitLogs ?? [],
        checkIns: checkIns ?? [],
      }),
    [
      customQuestion,
      selectedSections,
      contextRange,
      todayStr,
      includeJsonInstr,
      profile,
      activeProgramme,
      todayTemplate,
      templates,
      equipment,
      exercises,
      preferences,
      sessions,
      setLogs,
      cardioLogs,
      measurements,
      missedLogs,
      habitLogs,
      checkIns,
    ]
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedNotice('Prompt copied to clipboard. Photos are never included.');
      const now = new Date().toISOString();
      await db.chatGptConsultations.put({
        id: `cgpt-${Date.now()}`,
        templateKey: selectedTplKey,
        question: customQuestion,
        sharedSections: selectedSections,
        dateRangeLabel: contextRange,
        promptText: generatedPrompt,
        chatGptUrl: settings?.preferredChatGptUrl || 'https://chatgpt.com/',
        createdAt: now,
        updatedAt: now,
      });
      setTimeout(() => setCopiedNotice(''), 3500);
    } catch {
      setCopiedNotice('Copy failed — select and copy from the preview box.');
    }
  };

  const parsedModification = useMemo(() => {
    if (!importJsonText.trim()) return null;
    const knownIds = new Set((exercises ?? []).map((e) => e.id));
    return parseValidatedModificationJson(importJsonText, knownIds);
  }, [importJsonText, exercises]);

  const handleApplyProposal = async () => {
    if (!parsedModification || !parsedModification.ok) return;
    const mod = parsedModification.payload;
    const tpl =
      templates?.find((t) => t.id === mod.targetWorkoutId) ?? todayTemplate;
    if (!tpl) {
      setImportError('No matching workout template found for targetWorkoutId.');
      return;
    }

    const now = new Date().toISOString();
    const undoSnapshotJson = JSON.stringify(tpl);
    const updatedTpl = { ...tpl, exercises: [...tpl.exercises], updatedAt: now };

    if (
      mod.actionType === 'replace_exercise' &&
      mod.targetExerciseId &&
      typeof mod.proposedChanges.replacementExerciseId === 'string'
    ) {
      const repId = mod.proposedChanges.replacementExerciseId;
      updatedTpl.exercises = updatedTpl.exercises.map((e) =>
        e.exerciseId === mod.targetExerciseId ? { ...e, exerciseId: repId } : e
      );
    } else if (
      mod.actionType === 'change_sets' &&
      mod.targetExerciseId &&
      typeof mod.proposedChanges.targetSets === 'number'
    ) {
      const sets = Math.max(1, Math.min(8, mod.proposedChanges.targetSets));
      updatedTpl.exercises = updatedTpl.exercises.map((e) =>
        e.exerciseId === mod.targetExerciseId ? { ...e, targetSets: sets } : e
      );
    } else if (
      mod.actionType === 'adjust_weight' &&
      mod.targetExerciseId &&
      typeof mod.proposedChanges.suggestedWeightKg === 'number'
    ) {
      const w = Math.max(0, Math.min(400, mod.proposedChanges.suggestedWeightKg));
      updatedTpl.exercises = updatedTpl.exercises.map((e) =>
        e.exerciseId === mod.targetExerciseId ? { ...e, suggestedWeightKg: w } : e
      );
    } else if (
      mod.actionType === 'remove_exercise' &&
      mod.targetExerciseId
    ) {
      updatedTpl.exercises = updatedTpl.exercises
        .filter((e) => e.exerciseId !== mod.targetExerciseId)
        .map((e, i) => ({ ...e, order: i + 1 }));
    }

    await db.transaction('rw', [db.workoutTemplates, db.importedProposals], async () => {
      await db.workoutTemplates.put(updatedTpl);
      await db.importedProposals.put({
        id: `prop-${Date.now()}`,
        schemaVersion: mod.schemaVersion,
        actionType: mod.actionType,
        summary: `${mod.actionType}: ${mod.reason}`,
        rawJson: importJsonText,
        status: 'applied',
        undoSnapshotJson,
        createdAt: now,
        updatedAt: now,
      });
    });
    setImportJsonText('');
    setImportError('');
    setCopiedNotice('Validated modification applied. Undo available below.');
    setTimeout(() => setCopiedNotice(''), 3500);
  };

  const handleUndoProposal = async (proposalId: string, undoJson?: string) => {
    if (!undoJson) return;
    const prevTpl = JSON.parse(undoJson);
    await db.transaction('rw', [db.workoutTemplates, db.importedProposals], async () => {
      await db.workoutTemplates.put(prevTpl);
      await db.importedProposals.update(proposalId, {
        status: 'undone',
        updatedAt: new Date().toISOString(),
      });
    });
    setCopiedNotice('Reverted modification cleanly.');
  };

  const weeklyReview = useMemo(
    () =>
      buildWeeklyIntelligentReview({
        todayStr,
        sessions: sessions ?? [],
        setLogs: setLogs ?? [],
        cardioLogs: cardioLogs ?? [],
        exerciseSessions: exerciseSessions ?? [],
        exercises: exercises ?? [],
        missedLogs: missedLogs ?? [],
        measurements: measurements ?? [],
      }),
    [todayStr, sessions, setLogs, cardioLogs, exerciseSessions, exercises, missedLogs, measurements]
  );

  const nextMonthProposal = useMemo(() => {
    if (!activeProgramme || !templates || templates.length === 0) return null;
    return generateNextMonthProgramme({
      currentProgramme: activeProgramme,
      currentTemplates: templates,
      exercises: exercises ?? [],
      preferences: preferences ?? [],
      equipmentList: equipment ?? [],
      historicalSets: setLogs ?? [],
    });
  }, [activeProgramme, templates, exercises, preferences, equipment, setLogs]);

  const handleApproveNextMonth = async () => {
    if (!nextMonthProposal) return;
    const now = new Date().toISOString();
    const progId = `prog-${Date.now()}`;
    const endDate = computeProgrammeEndDate(
      nextMonthProposal.programme.startDate,
      nextMonthProposal.programme.durationWeeks
    );
    await db.transaction(
      'rw',
      [db.programmes, db.programmeWeeks, db.workoutTemplates, db.userSettings],
      async () => {
        await db.programmes.put({
          id: progId,
          name: nextMonthProposal.programme.name,
          startDate: nextMonthProposal.programme.startDate,
          endDate,
          durationWeeks: nextMonthProposal.programme.durationWeeks,
          totalScheduledWorkouts:
            nextMonthProposal.programme.durationWeeks * nextMonthProposal.templates.length,
          status: 'active',
          description: nextMonthProposal.programme.description,
          createdAt: now,
          updatedAt: now,
        });
        await db.programmeWeeks.bulkPut(
          nextMonthProposal.weeks.map((w) => ({
            ...w,
            id: `pw-${progId}-${w.weekNumber}`,
            programmeId: progId,
            createdAt: now,
            updatedAt: now,
          }))
        );
        await db.workoutTemplates.bulkPut(
          nextMonthProposal.templates.map((t) => ({
            ...t,
            id: `tpl-${progId}-${t.dayOfWeek}`,
            programmeId: progId,
            createdAt: now,
            updatedAt: now,
          }))
        );
        if (settings) {
          await db.userSettings.update(settings.id, {
            activeProgrammeId: progId,
            updatedAt: now,
          });
        }
      }
    );
    setCopiedNotice(`Saved & activated "${nextMonthProposal.programme.name}"`);
  };

  return (
    <div className="space-y-4 pb-nav-safe">
      <div>
        <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
          Zero-Cost Intelligence
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Personall Coach</h1>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            ['local', 'Local Coach'],
            ['chatgpt', 'Ask ChatGPT'],
            ['weekly', 'Weekly'],
            ['next_month', 'Next Block'],
          ] as Array<[CoachSubTab, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSubTab(k)}
            className={`min-h-[44px] rounded-xl text-xs font-bold border ${
              subTab === k
                ? 'bg-emerald-500 text-black border-emerald-500'
                : 'bg-[var(--vf-surface)] border-[var(--vf-border)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {copiedNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300 font-medium">
          {copiedNotice}
        </div>
      )}

      {subTab === 'local' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-3 text-xs text-[var(--vf-text-muted)]">
            <strong className="text-emerald-400">Local Smart Coach</strong> uses deterministic rules & your saved IndexedDB records (100% offline, zero paid APIs — not a cloud LLM).
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_LOCAL_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleAskLocalCoach(p)}
                className="min-h-[36px] px-3 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] text-xs font-medium hover:border-emerald-500/50"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {(conversations ?? []).map((c) => (
              <div
                key={c.id}
                className={`rounded-2xl p-3.5 text-sm space-y-1.5 ${
                  c.role === 'user'
                    ? 'bg-emerald-500/15 border border-emerald-500/30 ml-6'
                    : 'bg-[var(--vf-surface)] border border-[var(--vf-border)] mr-4'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {c.role === 'coach' && <Bot className="w-3.5 h-3.5" />}
                  <span>{c.role === 'user' ? 'You' : 'Local Coach'}</span>
                </div>
                <p className="leading-relaxed">{c.message}</p>
                {c.reasoning && (
                  <p className="text-[11px] text-[var(--vf-text-muted)]">
                    Why: {c.reasoning}
                  </p>
                )}
                {c.handoffRecommended && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomQuestion(query || c.message);
                      setSubTab('chatgpt');
                    }}
                    className="mt-1 min-h-[36px] px-3 rounded-lg bg-emerald-500 text-black font-bold text-xs"
                  >
                    Open Ask ChatGPT Handoff →
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskLocalCoach(query);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Ask Local Coach (e.g. Replace lat pulldown)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-sm"
            />
            <button
              type="submit"
              aria-label="Send coach question"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-emerald-500 text-black flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {subTab === 'chatgpt' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-bold">Ask ChatGPT (Zero-Cost Handoff)</h2>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Saved Consultation Template</span>
              <select
                value={selectedTplKey}
                onChange={(e) => {
                  const tpl = CHATGPT_TEMPLATES.find((t) => t.key === e.target.value);
                  setSelectedTplKey(e.target.value);
                  if (tpl) {
                    setCustomQuestion(tpl.questionTemplate);
                    setSelectedSections(tpl.defaultSections);
                    setIncludeJsonInstr(tpl.includeJsonInstruction);
                  }
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-xs font-semibold"
              >
                {CHATGPT_TEMPLATES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Your Question</span>
              <textarea
                rows={2}
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5 text-sm"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-xs text-[var(--vf-text-muted)]">Context Range</span>
                <select
                  value={contextRange}
                  onChange={(e) => setContextRange(e.target.value as ContextRangeKey)}
                  className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
                >
                  <option value="today">Today only</option>
                  <option value="7d">Last 7 days</option>
                  <option value="programme">Current programme</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 3 months</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs text-[var(--vf-text-muted)]">Saved ChatGPT URL</span>
                <input
                  type="url"
                  placeholder="https://chatgpt.com/"
                  value={settings?.preferredChatGptUrl ?? ''}
                  onChange={(e) =>
                    settings &&
                    db.userSettings.update(settings.id, {
                      preferredChatGptUrl: e.target.value,
                    })
                  }
                  className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--vf-text-muted)]">
                Approve Context Sections (Photos never included)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SECTIONS.map(([key, label]) => {
                  const active = selectedSections.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setSelectedSections((prev) =>
                          prev.includes(key)
                            ? prev.filter((k) => k !== key)
                            : [...prev, key]
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-[var(--vf-surface-elevated)] border-[var(--vf-border)] text-[var(--vf-text-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={showPrivacyPreview}
                onChange={(e) => setShowPrivacyPreview(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <span>Show privacy preview before copying</span>
            </label>

            {showPrivacyPreview && (
              <pre className="max-h-40 overflow-y-auto rounded-xl border border-[var(--vf-border)] bg-black/30 p-3 text-[11px] whitespace-pre-wrap font-mono">
                {generatedPrompt}
              </pre>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <ClipboardCopy className="w-4 h-4" />
                <span>Copy Prompt</span>
              </button>
              <a
                href={settings?.preferredChatGptUrl || 'https://chatgpt.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open ChatGPT</span>
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <FileJson className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold">Import Validated ChatGPT Change</h3>
            </div>
            <textarea
              rows={4}
              placeholder="Paste ChatGPT JSON modification block here..."
              value={importJsonText}
              onChange={(e) => {
                setImportJsonText(e.target.value);
                setImportError('');
              }}
              className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5 text-xs font-mono"
            />
            {parsedModification && !parsedModification.ok && (
              <p className="text-xs text-red-400">{parsedModification.error}</p>
            )}
            {importError && <p className="text-xs text-red-400">{importError}</p>}
            {parsedModification?.ok && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2 text-xs">
                <p className="font-bold text-emerald-400">
                  Preview: {parsedModification.payload.actionType} ({parsedModification.payload.scope})
                </p>
                <p>{parsedModification.payload.reason}</p>
                <button
                  type="button"
                  onClick={handleApplyProposal}
                  className="w-full min-h-[40px] rounded-lg bg-emerald-500 text-black font-bold flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirm & Apply Change</span>
                </button>
              </div>
            )}

            {proposals && proposals.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--vf-border)]">
                <p className="text-[11px] font-semibold text-[var(--vf-text-muted)]">
                  Recent Imported Changes
                </p>
                {proposals.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 text-xs rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2"
                  >
                    <span className="truncate">{p.summary}</span>
                    {p.status === 'applied' && p.undoSnapshotJson && (
                      <button
                        type="button"
                        onClick={() => handleUndoProposal(p.id, p.undoSnapshotJson)}
                        className="text-amber-400 font-semibold flex items-center gap-1 shrink-0"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Undo</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'weekly' && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">7-Day Performance Review</h2>
          </div>
          <p className="text-xs text-[var(--vf-text-muted)]">
            {weeklyReview.weekStart} to {weeklyReview.weekEnd}
          </p>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3">
              <p className="text-[var(--vf-text-muted)]">Attendance</p>
              <p className="text-lg font-bold tabular-nums">
                {weeklyReview.completedSessions}/{weeklyReview.plannedSessions} ({weeklyReview.attendancePct}%)
              </p>
            </div>
            <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3">
              <p className="text-[var(--vf-text-muted)]">Working Sets / Cardio</p>
              <p className="text-lg font-bold tabular-nums">
                {weeklyReview.totalWorkingSets} sets • {weeklyReview.totalCardioMin}m
              </p>
            </div>
          </div>
          {weeklyReview.musclesTrained.length > 0 && (
            <p className="text-xs">
              <strong>Muscles Trained:</strong> {weeklyReview.musclesTrained.join(', ')}
            </p>
          )}
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-400">Recommendations</p>
            {weeklyReview.recommendations.map((r, i) => (
              <p key={i} className="text-xs text-[var(--vf-text-muted)]">
                • {r}
              </p>
            ))}
          </div>
        </div>
      )}

      {subTab === 'next_month' && nextMonthProposal && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarPlus className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Next-Month Rule-Based Generator</h2>
          </div>
          <p className="text-xs text-[var(--vf-text-muted)]">
            Conservative continuation starting {nextMonthProposal.programme.startDate} (Sat/Sun rest preserved). Rule-based only — not presented as clinically validated specifically for you.
          </p>
          <div className="space-y-1.5">
            {nextMonthProposal.templates.map((t) => (
              <div
                key={t.dayOfWeek}
                className="rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs"
              >
                <p className="font-bold">{t.dayLabel}: {t.title}</p>
                <p className="text-[var(--vf-text-muted)]">
                  {t.exercises.length} exercises • ~{t.estimatedDurationMin} min
                </p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleApproveNextMonth}
            className="w-full min-h-[46px] rounded-xl bg-emerald-500 text-black font-bold text-xs"
          >
            Approve & Activate Next 4-Week Block
          </button>
        </div>
      )}
    </div>
  );
};
