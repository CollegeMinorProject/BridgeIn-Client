import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

interface NotificationState {
  Notification: number;
  JobNotification: number;
  ChatNotification: number;
  changeNotification: (num: number) => void;
  changeJobNotification: (num: number) => void;
  changeChatNotification: (num: number) => void;
  SetAll: (N: number, J: number, C: number) => void;
}

export const useNotificationStore = create<NotificationState>()(
  devtools(
    persist(
      (set) => ({
        Notification: 0,
        JobNotification: 0,
        ChatNotification: 0,
        changeNotification: (num) =>
          set({ Notification: num }, false, "notification/changeNotification"),

        changeJobNotification: (num) =>
          set(
            { JobNotification: num },
            false,
            "notification/changeJobNotification",
          ),

        changeChatNotification: (num) =>
          set(
            { ChatNotification: num },
            false,
            "notification/changeChatNotification",
          ),

        SetAll: (N, J, C) =>
          set(
            { Notification: N, JobNotification: J, ChatNotification: C },
            false,
            "notification/setAll",
          ),
      }),
      { name: "notification-storage" }, // localStorage key
    ),
    { name: "NotificationStore", store: "AppStore" },
  ),
);
