import { createPortal } from "react-dom";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ASSISTANT_LIMITS } from "@llmon/shared";
import { openShortcuts, useAssistant } from "../lib/assistant";
import { usePreferences } from "../lib/preferences";
import { readStored, writeStored } from "../lib/storage";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";

const TUCK_KEY = "llmon.assistant.tucked";

function History({ onClose }: { onClose: () => void }) {
  const text = usePreferences().copy.assistant;
  const assistant = useAssistant();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [assistant.history.length]);
  return (
    <section className="dock-history" aria-label={text.history}>
      <header>
        <h2>{text.history}</h2>
        <button
          type="button"
          className="icon-btn"
          disabled={assistant.history.length === 0}
          onClick={assistant.clear}
          aria-label={text.clear}
          title={text.clear}
        >
          <Icon name="trash" />
        </button>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={text.close}>
          <Icon name="close" />
        </button>
      </header>
      <div className="dock-history-list" ref={list}>
        {assistant.history.length === 0 && <p className="meta">{text.historyEmpty}</p>}
        {assistant.history.map((turn, index) => (
          <div key={index} className={`bubble bubble-${turn.role}`}>
            {turn.content}
          </div>
        ))}
      </div>
      <p className="meta">{text.note}</p>
    </section>
  );
}

/**
 * "Ask llmon" on every signed-in page, as assma's assistant dock: the lime to talk to, what
 * it says, a field to write in and the open page's suggestions. Collapsed, it is the design
 * kit's round dock button.
 */
export function LlmonDock() {
  const host = useAssistant().dockHost;
  // Inside an open modal dialog the dock must be part of it, or the modal makes it inert.
  return host ? createPortal(<Dock />, host) : <Dock />;
}

function Dock() {
  const text = usePreferences().copy.assistant;
  const assistant = useAssistant();
  const { phase, exchange, view } = assistant;
  const [input, setInput] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [tucked, setTucked] = useState(() => readStored(TUCK_KEY) !== "no");
  const [slow, setSlow] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  /** Position while stepping through earlier inputs with the arrow keys; null is the draft. */
  const [recall, setRecall] = useState<number | null>(null);
  const draft = useRef("");
  const listening = phase === "listening";
  const busy = phase === "thinking" || phase === "answering";

  useEffect(() => {
    setSlow(false);
    if (phase !== "thinking") {
      return;
    }
    const timer = window.setTimeout(() => setSlow(true), 9000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const setTuckedStored = (next: boolean) => {
    writeStored(TUCK_KEY, next ? null : "no");
    setTucked(next);
  };

  useEffect(() => {
    if (assistant.writing) {
      setTuckedStored(false);
      // A kept draft continues where it ended.
      const element = field.current;
      element?.focus();
      element?.setSelectionRange(element.value.length, element.value.length);
    }
  }, [assistant.writing]);

  const engaged = listening || busy || Boolean(exchange) || assistant.writing || historyOpen;
  const compact = tucked && !engaged;

  const onOrb = () => {
    if (compact) {
      setTuckedStored(false);
      assistant.setWriting(true);
    } else if (busy || phase === "speaking") {
      assistant.stop();
    } else if (assistant.voiceSupported) {
      assistant.talk();
    } else {
      assistant.setWriting(true);
    }
  };

  // The field grows with its text, up to a few lines, then scrolls.
  useLayoutEffect(() => {
    const element = field.current;
    if (element) {
      element.style.height = "auto";
      element.style.height = `${element.scrollHeight}px`;
    }
  }, [input, assistant.writing]);

  const asked = assistant.history
    .filter((turn) => turn.role === "user")
    .map((turn) => turn.content);

  const sendInput = () => {
    const value = input.trim();
    // While an answer is running, the text stays in the field instead of getting lost.
    if (!value || busy) {
      return;
    }
    void assistant.send(value);
    setInput("");
    setRecall(null);
    draft.current = "";
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    sendInput();
  };

  const showRecalled = (index: number | null) => {
    setRecall(index);
    const value = index === null ? draft.current : (asked[index] ?? "");
    setInput(value);
    // The caret goes to the end, as in a terminal.
    window.requestAnimationFrame(() => {
      field.current?.setSelectionRange(value.length, value.length);
    });
  };

  /**
   * Enter sends, Shift+Enter starts a new line, Ctrl/⌘+Enter also sends. Arrow up on the
   * first line recalls earlier inputs, arrow down on the last line goes forward again.
   */
  const onFieldKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }
    // Inside a dialog, Esc closes the conversation, not the dialog.
    if (event.key === "Escape" && assistant.dockHost) {
      event.preventDefault();
      event.stopPropagation();
      assistant.setWriting(false);
      assistant.dismiss();
      return;
    }
    const element = event.currentTarget;
    // On touch keyboards Enter writes a new line, as in most chat apps; the button sends.
    const touch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey || (!event.shiftKey && !touch))) {
      event.preventDefault();
      sendInput();
      return;
    }
    if (event.altKey || event.shiftKey || event.metaKey || event.ctrlKey || asked.length === 0) {
      return;
    }
    const caret = element.selectionStart;
    const collapsed = caret === element.selectionEnd;
    if (event.key === "ArrowUp" && collapsed && !input.slice(0, caret).includes("\n")) {
      const next = recall === null ? asked.length - 1 : recall - 1;
      if (next >= 0) {
        event.preventDefault();
        if (recall === null) {
          draft.current = input;
        }
        showRecalled(next);
      }
    } else if (
      event.key === "ArrowDown" &&
      collapsed &&
      recall !== null &&
      !input.slice(caret).includes("\n")
    ) {
      event.preventDefault();
      showRecalled(recall + 1 < asked.length ? recall + 1 : null);
    }
  };

  const left = ASSISTANT_LIMITS.message - input.length;
  const voiceProblem = assistant.voiceProblem ? text.voice[assistant.voiceProblem] : "";

  let line;
  if (listening) {
    line = (
      <div className="dock-line" key="listening">
        <p className="dock-heard">{assistant.interim || text.listening}</p>
        <p className="meta">{text.listeningHint}</p>
      </div>
    );
  } else if (exchange) {
    line = (
      <div className="dock-line" key="exchange">
        {exchange.question && (
          <p className="dock-you">
            <span>{text.you}</span> {exchange.question}
          </p>
        )}
        {exchange.done && (
          <p className="dock-done">
            <Icon name="check" size={14} /> {text.done[exchange.done]}
          </p>
        )}
        <p className="dock-reply" aria-live="polite">
          {exchange.reply ||
            (exchange.pending &&
              (exchange.position > 0
                ? text.queued(exchange.position)
                : slow
                  ? text.thinkingSlow
                  : text.thinking))}
          {exchange.pending && <span className="typing" aria-hidden="true" />}
        </p>
        {exchange.problem && (
          <p className="dock-problem" role="alert">
            {exchange.problem}
          </p>
        )}
      </div>
    );
  } else {
    line = (
      <div className="dock-line" key={`greeting-${view.page}`}>
        <p className="dock-reply">{text.greetings[view.page]}</p>
      </div>
    );
  }

  if (compact) {
    return (
      <button
        type="button"
        className="ll-dock"
        onClick={onOrb}
        aria-label={text.expand}
        title={`${text.expand} (/)`}
      >
        <BrandMark size={28} />
      </button>
    );
  }

  return (
    <aside className={`dock dock-${phase}`} aria-label={text.label}>
      {historyOpen && <History onClose={() => setHistoryOpen(false)} />}
      <div className="dock-bar">
        <button
          type="button"
          className="orb"
          onClick={onOrb}
          aria-pressed={listening}
          aria-label={
            listening
              ? text.stopListening
              : busy || phase === "speaking"
                ? text.stop
                : assistant.voiceSupported
                  ? text.talk
                  : text.write
          }
          title={listening ? text.stopListening : `${text.talk} (⌘/Ctrl J)`}
        >
          <BrandMark size={32} />
        </button>
        <div className="dock-body">
          {voiceProblem && (
            <p className="dock-problem" role="alert">
              {voiceProblem}
            </p>
          )}
          {line}
          {assistant.writing && (
            <form className="dock-form" onSubmit={submit}>
              <div className="dock-field">
                <textarea
                  ref={field}
                  rows={1}
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    setRecall(null);
                  }}
                  onKeyDown={onFieldKey}
                  placeholder={text.placeholder}
                  aria-label={text.write}
                  aria-describedby="dock-field-keys"
                  maxLength={ASSISTANT_LIMITS.message}
                />
                <button
                  className="btn primary dock-send"
                  disabled={!input.trim() || busy}
                  aria-label={text.send}
                  title={`${text.send} (Enter)`}
                >
                  <Icon name="send" />
                </button>
              </div>
              <p className="dock-field-keys" id="dock-field-keys">
                <span>
                  <kbd>Enter</kbd> {text.input.send}
                </span>
                <span>
                  <kbd>Shift</kbd>+<kbd>Enter</kbd> {text.input.newline}
                </span>
                {asked.length > 0 && (
                  <span>
                    <kbd>↑</kbd> {text.input.recall}
                  </span>
                )}
                <span>
                  <kbd>Esc</kbd> {text.input.close}
                </span>
                {left <= 150 && (
                  <span className={`dock-count ${left <= 0 ? "is-full" : ""}`} aria-live="polite">
                    {text.input.left(left)}
                  </span>
                )}
              </p>
            </form>
          )}
        </div>
        <div className="dock-tools">
          {exchange && !exchange.pending && (
            <button
              type="button"
              className="icon-btn"
              onClick={assistant.dismiss}
              aria-label={text.dismiss}
              title={`${text.dismiss} (Esc)`}
            >
              <Icon name="close" />
            </button>
          )}
          {assistant.voiceSupported && (
            <button
              type="button"
              className={`icon-btn ${listening ? "is-on" : ""}`}
              onClick={assistant.talk}
              disabled={busy}
              aria-pressed={listening}
              aria-label={listening ? text.stopListening : text.talk}
              title={`${listening ? text.stopListening : text.talk} (⌘/Ctrl J)`}
            >
              <Icon name={listening ? "stop" : "mic"} />
            </button>
          )}
          <button
            type="button"
            className={`icon-btn ${assistant.writing ? "is-on" : ""}`}
            onClick={() => assistant.setWriting(!assistant.writing)}
            aria-pressed={assistant.writing}
            aria-label={text.write}
            title={`${text.write} (/)`}
          >
            <Icon name="keyboard" />
          </button>
          {assistant.speakerSupported && (
            <button
              type="button"
              className={`icon-btn ${assistant.speakReplies ? "is-on" : ""}`}
              onClick={assistant.toggleSpeak}
              aria-pressed={assistant.speakReplies}
              aria-label={assistant.speakReplies ? text.speakOff : text.speakOn}
              title={`${assistant.speakReplies ? text.speakOff : text.speakOn} (V)`}
            >
              <Icon name={assistant.speakReplies ? "speaker" : "speakerOff"} />
            </button>
          )}
          <button
            type="button"
            className={`icon-btn ${historyOpen ? "is-on" : ""}`}
            onClick={() => setHistoryOpen((open) => !open)}
            aria-expanded={historyOpen}
            aria-label={text.history}
            title={text.history}
          >
            <Icon name="chat" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              setHistoryOpen(false);
              assistant.dismiss();
              assistant.setWriting(false);
              setTuckedStored(true);
            }}
            aria-label={text.minimize}
            title={text.minimize}
          >
            <Icon name="down" />
          </button>
        </div>
      </div>
      {!listening && !busy && (
        <div className="dock-hints">
          {!assistant.writing && (
            <span className="dock-keys">
              {assistant.voiceSupported && (
                <span>
                  <kbd>{text.keys.space}</kbd> {text.keys.talk}
                </span>
              )}
              <span>
                <kbd>/</kbd> {text.keys.write}
              </span>
              {assistant.speakerSupported && (
                <span>
                  <kbd>V</kbd> {text.keys.speak}
                </span>
              )}
              <button type="button" className="dock-guide" onClick={openShortcuts}>
                <kbd>?</kbd> {text.keys.all}
              </button>
            </span>
          )}
          <span className="dock-chips">
            {text.suggestions[view.page].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="chip edu-small"
                onClick={() => void assistant.send(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </span>
        </div>
      )}
    </aside>
  );
}
