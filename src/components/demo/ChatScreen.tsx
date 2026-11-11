'use client';

import {useEffect, useRef} from 'react';
import {Corners} from '../ui/Corners';
import {DemoHeader} from './DemoHeader';
import {useDemo} from './DemoProvider';
import {StepDone} from './StepDone';
import {StepMissing} from './StepMissing';
import {StepReview} from './StepReview';
import {StepStart} from './StepStart';

/** Chat simulado: móvil a pantalla completa; en escritorio, una columna centrada con marco. */
export function ChatScreen() {
  const {state} = useDemo();
  const step = state.chat.step;
  const mounted = useRef(false);

  // Al cambiar de paso el foco pasa al título de la nueva pantalla; al cargar la página no se mueve.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    document.getElementById('chat-heading')?.focus();
  }, [step]);

  return (
    <div className="blueprint blueprint-md mx-auto flex min-h-0 w-full max-w-[480px] flex-1 flex-col md:my-8 md:h-[min(844px,calc(100dvh-6rem))] md:min-h-[600px] md:flex-none">
      <Corners />
      <DemoHeader current="chat" />
      <main className="flex min-h-0 flex-1 flex-col">
        {step === 'start' && <StepStart />}
        {step === 'missing' && <StepMissing />}
        {step === 'review' && <StepReview />}
        {step === 'done' && <StepDone />}
      </main>
    </div>
  );
}
