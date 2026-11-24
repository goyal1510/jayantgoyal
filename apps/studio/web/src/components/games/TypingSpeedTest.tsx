"use client";

import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";

import {
  Clock,
  Save,
  History,
  Keyboard,
  RotateCcw,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

import { Button } from "@jayantgoyal/web-ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";

import {
  useTypingSpeedTest,
  type Duration,
} from "@/components/games/use-typing-speed-test";
import { TypingSpeedHistory } from "@/components/games/typing-speed-history";

export function TypingSpeedTest() {
  const {
    tab,
    setTab,
    text,
    typed,
    started,
    finished,
    elapsed,
    duration,
    setDuration,
    saving,
    inputRef,
    results,
    historyLoading,
    historyLoaded,
    historyPage,
    totalPages,
    currentWPM,
    accuracy,
    progress,
    timeLeft,
    bestWPM,
    avgWPM,
    avgAccuracy,
    handleInput,
    handleKeyDown,
    saveResult,
    resetTest,
    loadHistory,
  } = useTypingSpeedTest();

  return (
    <>
      <GamePageHeader
        game="typing-speed"
        actions={
          <>
            <GameAction
              icon={Keyboard}
              label="Test"
              aria-pressed={tab === "test"}
              variant={tab === "test" ? "secondary" : "outline"}
              onClick={() => setTab("test")}
            />
            <GameAction
              icon={History}
              label="History"
              aria-pressed={tab === "history"}
              variant={tab === "history" ? "secondary" : "outline"}
              onClick={() => setTab("history")}
            />
            <GameAction icon={RotateCcw} label="New text" onClick={resetTest} />
          </>
        }
      />
      <Card className="border-0 bg-transparent shadow-none">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {tab === "test" && !started ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm text-muted-foreground">
                Duration
              </span>
              {([30, 60, 120] as Duration[]).map((d) => (
                <Button
                  key={d}
                  variant={duration === d ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setDuration(d)}
                >
                  {d}s
                </Button>
              ))}
            </div>
          ) : null}
        </div>

        <CardContent className="p-0">
          {tab === "test" ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 overflow-hidden border-y border-border/70 sm:grid-cols-4 sm:divide-x sm:divide-border/70">
                <div className="border-b border-border/70 p-4 sm:border-b-0">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-500" />
                    <div>
                      <div className="text-xs text-muted-foreground">WPM</div>
                      <div className="text-xl font-bold">{currentWPM}</div>
                    </div>
                  </div>
                </div>
                <div className="border-b border-l border-border/70 p-4 sm:border-b-0 sm:border-l-0">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-emerald-500" />
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Accuracy
                      </div>
                      <div className="text-xl font-bold">{accuracy}%</div>
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Time left
                      </div>
                      <div className="text-xl font-bold">
                        {started ? `${Math.max(timeLeft, 0)}s` : `${duration}s`}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="border-l border-border/70 p-4 sm:border-l-0">
                  <div className="flex items-center gap-2">
                    <Keyboard className="h-4 w-4 text-purple-500" />
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Progress
                      </div>
                      <div className="text-xl font-bold">
                        {Math.round(progress)}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <Card
                className="cursor-text rounded-lg border-border bg-background shadow-none"
                onClick={() => inputRef.current?.focus()}
              >
                <CardContent className="relative p-4 sm:p-6">
                  <div className="select-none font-mono text-base leading-relaxed sm:text-lg">
                    {text.split("").map((char, i) => {
                      let className = "text-muted-foreground/50";
                      if (i < typed.length) {
                        className =
                          typed[i] === char
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-500 bg-red-100 dark:bg-red-900/30";
                      } else if (i === typed.length) {
                        className =
                          "text-foreground border-l-2 border-primary animate-pulse";
                      }
                      return (
                        <span key={i} className={className}>
                          {char}
                        </span>
                      );
                    })}
                  </div>
                  <textarea
                    ref={inputRef}
                    aria-label="Type the passage"
                    value={typed}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    disabled={finished}
                    className="absolute inset-0 h-full w-full cursor-text resize-none opacity-0"
                    autoFocus
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                  />
                  {!started && !finished && (
                    <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
                      <p className="text-sm text-muted-foreground">
                        Click here and start typing...
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {finished && (
                <Card className="border-emerald-200 dark:border-emerald-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Trophy className="h-5 w-5 text-amber-500" />
                      Test Complete!
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-3xl font-bold text-emerald-600">
                          {currentWPM}
                        </div>
                        <div className="text-sm text-muted-foreground">WPM</div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold">{accuracy}%</div>
                        <div className="text-sm text-muted-foreground">
                          Accuracy
                        </div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold">
                          {Math.min(elapsed, duration)}s
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Duration
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <GameAction
                        icon={Save}
                        label={saving ? "Saving result" : "Save result"}
                        onClick={saveResult}
                        disabled={saving}
                        variant="default"
                      />
                      <GameAction
                        icon={RotateCcw}
                        label="Try again"
                        onClick={resetTest}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <TypingSpeedHistory
                results={results}
                historyLoading={historyLoading}
                historyLoaded={historyLoaded}
                historyPage={historyPage}
                totalPages={totalPages}
                bestWPM={bestWPM}
                avgWPM={avgWPM}
                avgAccuracy={avgAccuracy}
                loadHistory={loadHistory}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
