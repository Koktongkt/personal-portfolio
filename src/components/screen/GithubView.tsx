import type { CSSProperties } from "react";
import { getGithubSnapshot } from "@/lib/github";
import Line from "./Line";

const WEEKS_SHOWN = 53;
const day = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const count = new Intl.NumberFormat("en");

/** The live contribution chart and recent activity. Each part explains itself when GitHub cannot be reached. */
export default async function GithubView() {
  const github = await getGithubSnapshot();
  const recent = github.contributions.slice(-WEEKS_SHOWN * 7);
  const offset = recent.length ? new Date(recent[0].date).getUTCDay() : 0;
  const days = recent.slice(Math.max(0, recent.length + offset - WEEKS_SHOWN * 7));
  const first = days.length ? new Date(days[0].date).getUTCDay() : 0;
  const weeks = Math.ceil((days.length + first) / 7);
  const months = days.flatMap((item, index) =>
    item.date.endsWith("-01") ? [{ date: item.date, column: Math.floor((index + first) / 7) + 1 }] : [],
  );

  return (
    <>
      {days.length > 0 ? (
        <>
          <div className="plot" tabIndex={0} role="group" aria-label="Contribution chart">
            <div className="chart" role="img" aria-label={`${count.format(github.contributionTotal)} contributions in the past 12 months`} style={{ "--weeks": weeks } as CSSProperties}>
              <div className="months" aria-hidden="true">
                {months.filter((item) => item.column <= weeks - 2).map((item) => (
                  <span key={item.date} style={{ gridColumn: `${item.column} / span 3` }}>
                    {month.format(new Date(item.date))}
                  </span>
                ))}
              </div>
              <div className="days">
                {days.map((item, index) => (
                  <span
                    key={item.date}
                    className={`cell l${item.level}`}
                    style={index === 0 ? { gridRowStart: first + 1 } : undefined}
                    title={`${item.count} ${item.count === 1 ? "contribution" : "contributions"} on ${day.format(new Date(item.date))}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <Line at={16} as="p" className="legend">
            <span>
              {count.format(github.contributionTotal)} contributions in the past 12 months
              {github.contributionsAllTime && `, ${count.format(github.contributionsAllTime)} all time`}
            </span>
            <span aria-hidden="true">
              less <i className="l0" />
              <i className="l1" />
              <i className="l2" />
              <i className="l3" />
              <i className="l4" /> more
            </span>
          </Line>
        </>
      ) : (
        <p className="quiet">The contribution chart cannot be reached right now.</p>
      )}
      {github.activities.length > 0 && (
        <ul className="log" aria-label="Recent activity">
          {github.activities.map((activity, index) => (
            <Line as="li" key={activity.id} at={18 + index}>
              <time dateTime={activity.date}>{activity.date.slice(0, 10)}</time>
              <span>
                {activity.action}{" "}
                <a className="lk" href={activity.url} target="_blank" rel="noopener noreferrer">
                  {activity.repo}
                </a>
              </span>
            </Line>
          ))}
        </ul>
      )}
      <Line at={24} as="p" className="log">
        <a className="lk" href={github.profileUrl} target="_blank" rel="noopener noreferrer">
          {github.profileUrl.replace("https://", "")}
        </a>
      </Line>
    </>
  );
}
