import { requireRole } from "@/lib/auth";
import { getLives, liveDate } from "@/lib/lives";
import { getClasses } from "@/lib/classes";
import type { LiveMeetingLink } from "@/lib/lives";
import { SearchableSelect } from "./SearchableSelect";
import { LiveLinksField } from "./LiveLinksField";
import { ActionForm, Modal, SearchList } from "./ui";

type LiveValues = {
  class_id?: number;
  title?: string;
  starts_at?: string;
  link?: string;
  meeting_links?: LiveMeetingLink[] | null;
};

export async function LiveFields({
  class_id,
  title,
  starts_at,
  link,
  meeting_links,
}: LiveValues) {
  const classes = await getClasses();
  const localTime = starts_at
    ? new Date(Date.parse(starts_at) + 330 * 60 * 1000)
        .toISOString()
        .slice(0, 16)
    : "";

  return (
    <>
      <SearchableSelect
        name="classId"
        label="Class"
        searchPlaceholder="Search by class name or ID"
        defaultValue={class_id ? String(class_id) : ""}
        options={classes.map((classRow) => ({
          value: String(classRow.class_id),
          label: `${classRow.class_name} (ID: ${classRow.class_id})`,
        }))}
        required
      />
      <label className="label">
        Live class name
        <input
          className="field"
          name="title"
          defaultValue={title}
          maxLength={120}
          required
        />
      </label>
      <label className="label">
        Date and time (Sri Lanka)
        <input
          className="field"
          type="datetime-local"
          name="startsAt"
          defaultValue={localTime}
          required
        />
      </label>
      <LiveLinksField
        initialLinks={
          meeting_links?.length
            ? meeting_links
            : link
              ? [{ label: "Join live class", url: link }]
              : undefined
        }
      />
    </>
  );
}

export async function LiveList() {
  await requireRole("teacher");
  const lives = await getLives("teacher");
  return (
    <section className="card">
      <h2 className="text-xl font-extrabold">Scheduled live classes</h2>
      <SearchList
        placeholder="Search by name or class"
        empty="No live classes yet."
        items={lives.map((live) => ({
          id: live.id,
          text: `${live.title} ${live.classes?.class_name ?? ""} ${live.class_id}`,
          node: (
            <div className="grid gap-2">
              <p className="font-extrabold">{live.title}</p>
              <p className="text-sm text-muted">
                {live.classes?.class_name ?? "Class unavailable"} ·{" "}
                {liveDate(live.starts_at)}
              </p>
              {(live.meeting_links?.length
                ? live.meeting_links
                : [{ label: "Join live class", url: live.link }]
              ).map((meetingLink) => (
                <a
                  key={`${meetingLink.label}:${meetingLink.url}`}
                  className="break-all text-sm text-accent underline"
                  href={meetingLink.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {meetingLink.label}
                </a>
              ))}
              <div className="flex gap-2">
                <Modal trigger="Edit" title="Edit live class">
                  <ActionForm name="updateLive" submit="Save">
                    <input type="hidden" name="id" value={live.id} />
                    <LiveFields {...live} />
                  </ActionForm>
                </Modal>
                <Modal trigger="Delete" title="Delete this live class?" danger>
                  <ActionForm name="deleteLive" submit="Delete" danger>
                    <p className="text-sm text-muted">
                      {live.title} will be removed for students.
                    </p>
                    <input type="hidden" name="id" value={live.id} />
                  </ActionForm>
                </Modal>
              </div>
            </div>
          ),
        }))}
      />
    </section>
  );
}
