const shanghaiFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export interface ShanghaiTime {
  directory: string;
  filename: string;
  display: string;
}

export function getShanghaiTime(timestamp: number): ShanghaiTime {
  const values: Record<string, string> = {};
  for (const part of shanghaiFormatter.formatToParts(new Date(timestamp))) {
    if (part.type !== "literal") values[part.type] = part.value;
  }

  const { year, month, day, hour, minute } = values;
  return {
    directory: `${year}_${month}${day}`,
    filename: `${hour}:${minute}_res.txt`,
    display: `${year}-${month}-${day} ${hour}:${minute}`,
  };
}
