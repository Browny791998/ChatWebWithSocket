"use client";

import React from "react";
import MessageBubble from "./MessageBubble";

type Message = {
  id: string;
  text: string;
  username?: string;
  avatar?: string;
  time?: string;
  system?: boolean;
};

type MessageListProps = {
  messages: Message[];
  currentUsername: string;
  bottomRef: React.RefObject<HTMLDivElement | null>;
};

const formatTime = (time?: string) => {
  if (!time) return "";
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60000) return "just now";
  if (diffMs < 60 * 60000) {
    const minutes = Math.floor(diffMs / 60000);
    return `${minutes}m ago`;
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export default function MessageList({
  messages,
  currentUsername,
  bottomRef,
}: MessageListProps) {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 md:px-6">
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const isCompact =
          !message.system &&
          !previous?.system &&
          previous?.username === message.username;

        return (
          <div
            key={message.id}
            className={index === 0 ? "" : isCompact ? "mt-2" : "mt-4"}
          >
            <MessageBubble
              message={message}
              isOwn={message.username === currentUsername}
              isCompact={Boolean(isCompact)}
              timeLabel={formatTime(message.time)}
            />
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
