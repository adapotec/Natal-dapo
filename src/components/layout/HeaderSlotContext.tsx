"use client";

import React, { createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";

interface HeaderSlotContextType {
  actionsContainer: HTMLDivElement | null;
  subtitleContainer: HTMLDivElement | null;
  setActionsContainer: (node: HTMLDivElement | null) => void;
  setSubtitleContainer: (node: HTMLDivElement | null) => void;
}

const HeaderSlotContext = createContext<HeaderSlotContextType>({
  actionsContainer: null,
  subtitleContainer: null,
  setActionsContainer: () => {},
  setSubtitleContainer: () => {},
});

export function HeaderSlotProvider({ children }: { children: React.ReactNode }) {
  const [actionsContainer, setActionsContainer] = useState<HTMLDivElement | null>(
    null
  );
  const [subtitleContainer, setSubtitleContainer] = useState<HTMLDivElement | null>(
    null
  );

  return (
    <HeaderSlotContext.Provider
      value={{
        actionsContainer,
        subtitleContainer,
        setActionsContainer,
        setSubtitleContainer,
      }}
    >
      {children}
    </HeaderSlotContext.Provider>
  );
}

export function useHeaderSlots() {
  return useContext(HeaderSlotContext);
}

export function TopbarSlot({
  subtitle,
  actions,
}: {
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const { actionsContainer, subtitleContainer } = useHeaderSlots();

  return (
    <>
      {subtitle && subtitleContainer
        ? createPortal(subtitle, subtitleContainer)
        : null}
      {actions && actionsContainer ? createPortal(actions, actionsContainer) : null}
    </>
  );
}
