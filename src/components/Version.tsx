import packageJson from "../../package.json";

export function Version() {
  return (
    <footer
      aria-label="Application version"
      style={{ marginTop: "1rem", opacity: 0.7 }}
    >
      version: {packageJson.version}
    </footer>
  );
}
