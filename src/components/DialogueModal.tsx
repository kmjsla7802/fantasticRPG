import { ActiveDialogue, DialogueAction } from '../game/types';
import { PortraitBox } from './SkillIcon';

interface DialogueModalProps {
  dialogue: ActiveDialogue;
  onAction: (action: DialogueAction) => void;
}

export function DialogueModal({ dialogue, onAction }: DialogueModalProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="rpg-panel animate-pop-in pointer-events-auto flex w-full max-w-2xl flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-start sm:gap-4">
        <PortraitBox
          portrait={dialogue.portrait}
          portraitColor={dialogue.portraitColor}
          alt={dialogue.speakerName}
          className="h-20 w-20 sm:h-24 sm:w-24"
        />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-baseline gap-2">
            <h3 className="text-lg text-[#2A241E]">{dialogue.speakerName}</h3>
            <span className="text-xs text-[#7A6652]">{dialogue.speakerTitle}</span>
          </div>
          <p className="mb-3 text-sm leading-relaxed text-[#3A3026]">{dialogue.text}</p>
          <div className="flex flex-wrap gap-2">
            {dialogue.actions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onAction(act)}
                className={`rpg-btn rounded-xl px-3.5 py-1.5 text-sm whitespace-nowrap cursor-pointer ${
                  act.kind === 'accept_job_quest' || act.kind === 'select_job'
                    ? 'bg-[#D94A38] text-[#FFF9EE]'
                    : act.kind === 'abandon_job' || act.kind === 'abandon_job_quest'
                    ? 'bg-[#E8D0C5] text-[#8F3A2A]'
                    : act.kind === 'close'
                    ? 'bg-[#E5DBC3] text-[#2A241E]'
                    : 'bg-[#E5A32E] text-[#2A241E]'
                }`}
              >
                {act.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
