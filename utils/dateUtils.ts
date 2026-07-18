import { formatDistanceToNow } from "date-fns";

export const formatDate = (timestamp: number | string): string => {
  let date: Date;
  if (typeof timestamp === 'string') {
    date = new Date(timestamp);
  } else {
    date = new Date(timestamp);
  }
  
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const getRelativeTime = (timestamp: number | string): string => {
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, { addSuffix: true });
};
