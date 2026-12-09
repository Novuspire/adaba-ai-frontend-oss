// Design fixtures only. Never used by the live lawyer directory.
type LawyerStatus = "Available" | "Assigned" | "Limited capacity";

type AssignedCase = {
  id: string;
  survivor: string;
  stage: string;
  status: string;
  assignedOn: string;
};

type Lawyer = {
  id: string;
  name: string;
  initials: string;
  firm: string;
  specialties: string;
  activeCases: number;
  status: LawyerStatus;
  lastAssigned: string;
  email: string;
  phone: string;
  location: string;
  openReviews: number;
  recentAssignments: number;
  availableThisWeek: number;
  assignedCases: AssignedCase[];
  notes: string;
  lastUpdated: string;
};

type LawyerSeed = Pick<Lawyer, "id" | "name" | "initials" | "firm" | "specialties" | "activeCases" | "status" | "lastAssigned"> &
  Partial<Omit<Lawyer, "id" | "name" | "initials" | "firm" | "specialties" | "activeCases" | "status" | "lastAssigned">>;

function makeLawyer(seed: LawyerSeed): Lawyer {
  return {
    email: `${seed.id}@example.org`,
    phone: "+27 00 000 0000",
    location: "South Africa",
    openReviews: 0,
    recentAssignments: 0,
    availableThisWeek: seed.status === "Available" ? 1 : 0,
    assignedCases: [],
    notes: "No notes have been added to this profile.",
    lastUpdated: seed.lastAssigned,
    ...seed,
  };
}

export const INITIAL_LAWYERS: Lawyer[] = [
  makeLawyer({
    id: "amina-okafor", name: "Amina Okafor", initials: "AO", firm: "TFGBV",
    specialties: "Women's Rights · Family Law", activeCases: 2, status: "Available", lastAssigned: "Sep 12, 2024",
    email: "amina.okafor@example.org", phone: "+27 00 803 123 4567", location: "Lagos, Nigeria",
    openReviews: 1, recentAssignments: 1, availableThisWeek: 1,
    assignedCases: [
      { id: "ADA-2024-001", survivor: "Hope S.", stage: "Legal Preparation", status: "In Progress", assignedOn: "Sep 12, 2024" },
      { id: "ADA-2024-018", survivor: "Tola M.", stage: "Court Filing", status: "In Progress", assignedOn: "Oct 1, 2024" },
    ],
    notes: "Reliable and responsive. Strong with TFGBV cases. Prefers early case briefings.",
    lastUpdated: "Oct 2, 2024",
  }),
  makeLawyer({
    id: "bayo-daramola", name: "Bayo Daramola", initials: "BD", firm: "Digital Rights Clinic",
    specialties: "Digital Rights · Cyber Harassment", activeCases: 3, status: "Assigned", lastAssigned: "Oct 2, 2024",
    email: "bayo.daramola@example.org", phone: "+234 00 000 0012", location: "Lagos, Nigeria",
    assignedCases: [{ id: "ADA-2024-021", survivor: "N. A.", stage: "Evidence Review", status: "In Progress", assignedOn: "Oct 2, 2024" }],
  }),
  makeLawyer({
    id: "chinelo-iwobi", name: "Chinelo Iwobi", initials: "CI", firm: "Safe Communities Legal Centre",
    specialties: "Sexual Violence · Child Protection", activeCases: 1, status: "Available", lastAssigned: "Sep 28, 2024",
    email: "chinelo.iwobi@example.org", phone: "+234 00 000 0013", location: "Abuja, Nigeria",
    availableThisWeek: 2,
  }),
  makeLawyer({
    id: "tunde-kareem", name: "Tunde Kareem", initials: "TK", firm: "Kareem Legal",
    specialties: "Technology Law · Privacy", activeCases: 2, status: "Limited capacity", lastAssigned: "Oct 1, 2024",
    email: "tunde.kareem@example.org", phone: "+234 00 000 0014", location: "Lagos, Nigeria",
  }),
  makeLawyer({
    id: "ezinne-nwosu", name: "Ezinne Nwosu", initials: "EN", firm: "Justice Access Network",
    specialties: "Gender Rights · Advocacy", activeCases: 0, status: "Available", lastAssigned: "Aug 20, 2024",
    email: "ezinne.nwosu@example.org", phone: "+234 00 000 0015", location: "Enugu, Nigeria",
    availableThisWeek: 2,
  }),
  makeLawyer({
    id: "mohammed-jallo", name: "Mohammed Jallo", initials: "MJ", firm: "Jallo & Partners",
    specialties: "Human Rights · Criminal Law", activeCases: 1, status: "Assigned", lastAssigned: "Sep 25, 2024",
    email: "mohammed.jallo@example.org", phone: "+234 00 000 0016", location: "Kano, Nigeria",
  }),
  makeLawyer({
    id: "fatima-ahmed", name: "Fatima Ahmed", initials: "FA", firm: "Digital Safety Initiative",
    specialties: "Online Harassment · Digital Safety", activeCases: 1, status: "Available", lastAssigned: "Sep 14, 2024",
    email: "fatima.ahmed@example.org", phone: "+234 00 000 0017", location: "Abuja, Nigeria",
    availableThisWeek: 1,
  }),
  makeLawyer({
    id: "adeola-james", name: "Adeola James", initials: "AJ", firm: "Open Justice Chambers",
    specialties: "Family Law · Survivor Support", activeCases: 2, status: "Available", lastAssigned: "Sep 9, 2024",
    email: "adeola.james@example.org", phone: "+234 00 000 0018", location: "Lagos, Nigeria",
  }),
  makeLawyer({
    id: "ifeoma-eze", name: "Ifeoma Eze", initials: "IE", firm: "Civic Rights Office",
    specialties: "Privacy · Data Protection", activeCases: 2, status: "Assigned", lastAssigned: "Sep 3, 2024",
    email: "ifeoma.eze@example.org", phone: "+234 00 000 0019", location: "Port Harcourt, Nigeria",
  }),
  makeLawyer({
    id: "kofi-mensah", name: "Kofi Mensah", initials: "KM", firm: "Mensah Legal Aid",
    specialties: "Cyber Harassment · Human Rights", activeCases: 1, status: "Available", lastAssigned: "Aug 29, 2024",
    email: "kofi.mensah@example.org", phone: "+233 00 000 0020", location: "Accra, Ghana",
  }),
  makeLawyer({
    id: "amara-nwosu", name: "Amara Nwosu", initials: "AN", firm: "Women's Justice Project",
    specialties: "Women's Rights · Child Protection", activeCases: 0, status: "Available", lastAssigned: "Aug 18, 2024",
    email: "amara.nwosu@example.org", phone: "+234 00 000 0021", location: "Enugu, Nigeria",
  }),
  makeLawyer({
    id: "nosa-adekoya", name: "Nosa Adekoya", initials: "NA", firm: "Adekoya & Cole",
    specialties: "Technology Law · Evidence", activeCases: 2, status: "Assigned", lastAssigned: "Aug 12, 2024",
    email: "nosa.adekoya@example.org", phone: "+234 00 000 0022", location: "Lagos, Nigeria",
  }),
];
