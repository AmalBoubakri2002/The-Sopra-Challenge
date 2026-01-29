export default function ThemeLogo({ logo, size = 160 }) {
  return (
    <img
      src={logo}
      alt="Logo thème"
      style={{
        width: size,
        height: size,
        objectFit: "contain",
      }}
    />
  );
}
