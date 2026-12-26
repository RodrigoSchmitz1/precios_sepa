/* El chango, dibujado: cuatro trazos con el color de quien lo use. */
export default function LogoChango({ tam = 22 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="currentColor" fillOpacity="0.3" />
      <circle cx="9" cy="19.5" r="1.8" fill="currentColor" />
      <circle cx="16.5" cy="19.5" r="1.8" fill="currentColor" />
    </svg>
  );
}
