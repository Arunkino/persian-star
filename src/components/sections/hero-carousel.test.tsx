import { act, fireEvent, render, screen } from "@testing-library/react";
import { HeroCarousel, INTERVAL_MS, type HeroSlide } from "./hero-carousel";

const slides: HeroSlide[] = [
  { name: "VIPEX", src: "/images/hero/a-1200x1500.webp", alt: "VIPEX slide" },
  { name: "ViSafe", src: "/images/hero/b-1200x1500.webp", alt: "ViSafe slide" },
];
const SLIDE_DONE_MS = 1200; // just past the 1.1 s slide transition

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
}

const renderCarousel = () => render(<HeroCarousel slides={slides} sizes="50vw" />);
const tick = (ms: number) => act(() => void jest.advanceTimersByTime(ms));
const region = () => screen.getByRole("region", { name: "Our own brands" });
const dot = (name: string) => screen.getByRole("button", { name: `Show ${name}` });
/** Name of the slide that is not aria-hidden. */
const activeSlide = () =>
  screen
    .getAllByRole("group", { hidden: true })
    .filter((el) => el.getAttribute("aria-hidden") === "false")
    .map((el) => el.getAttribute("aria-label"));

beforeEach(() => {
  jest.useFakeTimers();
  mockReducedMotion(false);
});
afterEach(() => jest.useRealTimers());

test("starts on the first slide with only it exposed", () => {
  renderCarousel();
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  expect(dot("VIPEX").getAttribute("aria-current")).toBe("true");
  expect(dot("ViSafe").getAttribute("aria-current")).toBe("false");
  expect(screen.getAllByRole("img", { hidden: true })).toHaveLength(2);
});

test("auto-advances every interval and wraps around", () => {
  renderCarousel();
  tick(INTERVAL_MS - 1);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  tick(1);
  expect(activeSlide()).toEqual(["2 of 2: ViSafe"]);
  tick(INTERVAL_MS);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
});

test("pauses while hovered and resumes on leave", () => {
  renderCarousel();
  fireEvent.mouseEnter(region());
  tick(INTERVAL_MS * 3);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  fireEvent.mouseLeave(region());
  tick(INTERVAL_MS);
  expect(activeSlide()).toEqual(["2 of 2: ViSafe"]);
});

test("stays paused while focus is inside, even if the mouse leaves", () => {
  renderCarousel();
  act(() => dot("ViSafe").focus());
  fireEvent.mouseEnter(region());
  fireEvent.mouseLeave(region());
  tick(INTERVAL_MS * 3);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  // Moving focus between controls inside the carousel keeps it paused.
  act(() => dot("VIPEX").focus());
  tick(INTERVAL_MS * 3);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  act(() => dot("VIPEX").blur());
  tick(INTERVAL_MS);
  expect(activeSlide()).toEqual(["2 of 2: ViSafe"]);
});

test("a dot shows its slide and announces changes while not rotating", () => {
  renderCarousel();
  fireEvent.mouseEnter(region());
  fireEvent.click(dot("ViSafe"));
  expect(activeSlide()).toEqual(["2 of 2: ViSafe"]);
  expect(dot("ViSafe").getAttribute("aria-current")).toBe("true");
  expect(region().querySelector("[aria-live]")?.getAttribute("aria-live")).toBe("polite");
});

test("ignores picks until the running transition finishes", () => {
  renderCarousel();
  fireEvent.click(dot("ViSafe"));
  fireEvent.click(dot("VIPEX"));
  expect(activeSlide()).toEqual(["2 of 2: ViSafe"]);
  tick(SLIDE_DONE_MS);
  fireEvent.click(dot("VIPEX"));
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
});

test("the pause button stops autoplay until play is pressed", () => {
  renderCarousel();
  fireEvent.click(screen.getByRole("button", { name: "Pause slideshow" }));
  tick(INTERVAL_MS * 3);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  fireEvent.click(screen.getByRole("button", { name: "Play slideshow" }));
  tick(INTERVAL_MS);
  expect(activeSlide()).toEqual(["2 of 2: ViSafe"]);
});

test("does not autoplay for reduced-motion users", () => {
  mockReducedMotion(true);
  renderCarousel();
  tick(INTERVAL_MS * 3);
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
  expect(screen.queryByRole("button", { name: /slideshow/ })).toBeNull();
  // Dots still work, with no transition lock.
  fireEvent.click(dot("ViSafe"));
  fireEvent.click(dot("VIPEX"));
  expect(activeSlide()).toEqual(["1 of 2: VIPEX"]);
});

test("a single slide renders no controls", () => {
  render(<HeroCarousel slides={slides.slice(0, 1)} sizes="50vw" />);
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});
