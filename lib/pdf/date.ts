export function formatHijri(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  try {
    // Use Intl with islamic calendar if available
    const fmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    return fmt.format(d);
  } catch (e) {
    // Fallback: return ISO date if Intl not supported
    return d.toISOString().split('T')[0];
  }
}
