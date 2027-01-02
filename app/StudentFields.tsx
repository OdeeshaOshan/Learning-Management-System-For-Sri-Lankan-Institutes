import type { Details } from "@/lib/student-details";

export function StudentFields({ d }: { d?: Partial<Details> }) {
  const input = (
    label: string,
    name: string,
    value?: string | number | null,
    type = "text",
    required = true,
  ) => (
    <label className="label">
      {label}
      <input
        className="field"
        name={name}
        type={type}
        defaultValue={value ?? ""}
        required={required}
      />
    </label>
  );

  return (
    <>
      {input("Address", "address", d?.address)}
      {input("Date of birth", "dateOfBirth", d?.date_of_birth, "date")}
      {input("NIC number", "nic", d?.nic)}
      {input("School name, or “Private”", "school", d?.school)}
      <label className="label">
        Attempt
        <select className="field" name="shy" defaultValue={d?.shy ?? ""} required>
          <option value="" disabled>Choose</option>
          <option value="1">1st shy</option>
          <option value="2">2nd shy</option>
          <option value="3">3rd shy</option>
        </select>
      </label>
      {input("Exam year", "examYear", d?.exam_year, "number")}
      {input("Guardian mobile", "guardianMobile", d?.guardian_mobile, "tel")}
      {input("Student phone (optional)", "phone", d?.phone, "tel", false)}
      {input("Email (optional)", "email", d?.email, "email", false)}
    </>
  );
}
