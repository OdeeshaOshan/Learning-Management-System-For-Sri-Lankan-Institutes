export type Details = {
  address: string | null;
  date_of_birth: string | null;
  nic: string | null;
  school: string | null;
  shy: number | null;
  exam_year: number | null;
  guardian_mobile: string | null;
  phone: string | null;
  email: string | null;
};

export const DETAIL_COLUMNS =
  "address, date_of_birth, nic, school, shy, exam_year, guardian_mobile";

export function readDetails(formData: FormData): Details {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const d = {
    address: text("address"),
    date_of_birth: text("dateOfBirth"),
    nic: text("nic").toUpperCase(),
    school: text("school"),
    shy: Number(text("shy")),
    exam_year: Number(text("examYear")),
    guardian_mobile: text("guardianMobile").replace(/[\s-]/g, ""),
    phone: text("phone") || null,
    email: text("email").toLowerCase() || null,
  };
  const dateOfBirth = new Date(`${d.date_of_birth}T00:00:00.000Z`);

  if (!d.address || d.address.length > 200) throw new Error("Enter an address up to 200 characters.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(d.date_of_birth) ||
    Number.isNaN(dateOfBirth.getTime()) ||
    dateOfBirth.toISOString().slice(0, 10) !== d.date_of_birth ||
    dateOfBirth.getTime() > Date.now()
  ) {
    throw new Error("Enter a valid date of birth.");
  }
  if (!/^(\d{9}[VX]|\d{12})$/.test(d.nic)) {
    throw new Error("NIC must be 12 digits, or 9 digits followed by V or X.");
  }
  if (!d.school || d.school.length > 120) throw new Error("Enter the school, or “Private”.");
  if (![1, 2, 3].includes(d.shy)) throw new Error("Choose 1st, 2nd or 3rd shy.");
  if (!Number.isInteger(d.exam_year) || d.exam_year < 2025 || d.exam_year > 2040) {
    throw new Error("Enter an exam year between 2025 and 2040.");
  }
  if (!/^(\+94|0)7\d{8}$/.test(d.guardian_mobile)) {
    throw new Error("Enter the guardian’s mobile, for example 0771234567.");
  }
  if (d.phone && !/^\+?[0-9\s().-]{5,32}$/.test(d.phone)) {
    throw new Error("Enter a valid phone number or leave it blank.");
  }
  if (d.email && (d.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))) {
    throw new Error("Enter a valid email address or leave it blank.");
  }

  return d;
}
