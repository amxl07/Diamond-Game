// The Freedom Sequence logo: the client's own artwork, never redrawn. Two versions, each with its background taken
// out so it sits on any surface: navy on light surfaces, white on dark ones.
//   <Logo />               follows the system theme (light pages: navy; dark mode: white)
//   <Logo onNavy />        always white, for the navy frame and the sign-in panel
import navyLogo from '../assets/brand/freedom-sequence-light.webp';
import whiteLogo from '../assets/brand/freedom-sequence-dark.webp';

const ALT = 'The Freedom Sequence';

export function Logo({ onNavy = false }) {
  if (onNavy) return <img className="brand-logo" src={whiteLogo} alt={ALT} width="600" height="448" />;
  return (
    <picture>
      <source srcSet={whiteLogo} media="(prefers-color-scheme: dark)" />
      <img className="brand-logo" src={navyLogo} alt={ALT} width="600" height="448" />
    </picture>
  );
}
