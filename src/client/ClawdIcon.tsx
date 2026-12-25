const bodyAndEyes = [
  'M2 3h12v2H2zM2 5h12v2H2zM2 7h12v1H2z',
  'M0 8h16v2H0zM2 10h12v1H2z',
  'M3 11h1v2H3zM5 11h1v2H5zM10 11h1v2H10zM12 11h1v2H12z',
  'M4 5h1v2H4zM11 5h1v2H11z',
].join('')

export function ClawdIcon() {
  return <svg
    aria-hidden="true"
    width="1em"
    height="1em"
    viewBox="0 0 16 16"
    fill="currentColor"
    fillRule="evenodd"
    shapeRendering="crispEdges"
  >
    <path d={bodyAndEyes} />
  </svg>
}
