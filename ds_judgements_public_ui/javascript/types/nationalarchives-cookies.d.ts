declare module "@nationalarchives/cookies" {
  export default class Cookies {
    on(
      event: "changePreference",
      callback: (preferences: Record<string, boolean>) => void,
    ): void;
  }
}
