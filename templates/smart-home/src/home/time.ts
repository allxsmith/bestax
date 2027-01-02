/** Hours of a day, as the drawing and the day's strip count them: 18.5 is 6:30 PM. */
export const hourOf = (date: Date) =>
  date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;

export const midnightOf = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** The moment `hour` falls on the day of `date`. */
export const atHour = (date: Date, hour: number) => {
  const at = midnightOf(date);
  at.setMinutes(Math.round(hour * 60));
  return at;
};

export const clock = (at: Date | number) => {
  const minutes = Math.round((typeof at === 'number' ? at : hourOf(at)) * 60);
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
};

export const weekday = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'long' });

export const monthDay = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

/** "9:30 PM" from the "21:30" a saved time is kept as. */
export const clockOf = (time: string) => clock(hoursIn(time));

export const hoursIn = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours + minutes / 60;
};
