export const members = [
  { id: 'seonghee', name: '조성희', role: '을장' }, { id: 'yena', name: '도예나', role: '서기' },
  { id: 'juhyeon', name: '최주현', role: '가장' }, { id: 'hyosang', name: '안효상', role: '부가장' }, { id: 'taeyeon', name: '김태연', role: '가장' },
] as const;
export const leader = members[0];
export const habits = [
  { id: 'bible', name: '성경읽기', short: '성경', goal: 7 },
  { id: 'worship', name: '공예배 참석', short: '공예배', goal: 1 },
  { id: 'dawn', name: '새벽예배 참석', short: '새벽예배', goal: 1 },
  { id: 'qt', name: '큐티', short: 'Q.T.', goal: 7 },
  { id: 'prayer', name: '기도', short: '기도', goal: 7 },
] as const;
export const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
export type Member = typeof members[number]['id'];
export type Habit = typeof habits[number]['id'];
export type Check = { member: Member; day: string; habit: Habit };
export type Prayer = { id: string; member: Member; message: string };
export type Goal = { id: string; message: string; done: boolean; created_at?: string };
export type NoticeRecord = { id: string; message: string; created_at: string; updated_at?: string };
export type DevotionData = { checks: Check[]; prayers: Prayer[]; notices: NoticeRecord[]; goals: Goal[] };
export const habitLabel = (habit: typeof habits[number], member: Member) =>
  habit.id === 'prayer' ? `기도 ${member === leader.id ? 30 : 10}분` : habit.name;

const dayMs = 86_400_000;
export const todayKorea = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
export const asDate = (value: string) => new Date(`${value}T00:00:00Z`);
export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
export const shiftDay = (day: string, by: number) => dateKey(new Date(+asDate(day) + by * dayMs));
export const weekStart = (day: string) => shiftDay(day, -asDate(day).getUTCDay());
export const monthStart = (day: string) => `${day.slice(0, 7)}-01`;
export function shiftMonth(month: string, by: number) {
  const date = asDate(month);
  date.setUTCMonth(date.getUTCMonth() + by);
  return dateKey(date);
}
export const dateRange = (day: string, length: number) => Array.from({ length }, (_, i) => shiftDay(day, i));
export const shortDate = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8))}`;
export const dateLabel = (day: string) => day.replaceAll('-', '.');
export const checkKey = ({ member, day, habit }: Check) => `${member}/${day}/${habit}`;
export const percent = (count: number, goal: number) => goal ? Math.min(100, Math.round(100 * count / goal)) : 0;
