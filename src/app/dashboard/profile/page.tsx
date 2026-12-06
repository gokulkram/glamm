import { redirect } from "next/navigation";
import { Lock, Mail, Phone, MapPin, Droplet, CalendarDays } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { PersonalInfoForm, BloodGroupForm, BankDetailsForm, SingleTextAreaForm, ContactDetailsForm, NomineeForm } from "@/components/profile/profile-form";
import { PasswordForm } from "@/components/profile/password-form";
import { PhotoEditField } from "@/components/profile/photo-edit-field";
import { PrivacySettingsForm } from "@/components/profile/privacy-settings-form";
import { BlockedUsersList } from "@/components/profile/blocked-users-list";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { MyDocuments } from "@/components/profile/my-documents";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { isPlaceholderPhoto, ownerViewPhotoUrl } from "@/lib/photo-approval";
import { JourneyResultCard } from "@/components/benefit/journey-result-card";
import { getJourneyResult, PAYOUT_KIND } from "@/lib/benefit-achiever";
import { getMemberDocuments, getLoginHistory } from "@/lib/admin/member-management";
import {
  updateEducationInfo,
  updateJobInfo,
  updateHobbyInfo,
  updateSportsInfo,
} from "@/app/actions/profile";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: initialTab } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/profile");

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    include: { profile: true },
  });
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, myDocuments, loginHistory, journey, journeyPrizeGiven] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    user.profile ? getMemberDocuments(user.id) : [],
    user.profile ? getLoginHistory(user.id) : [],
    getJourneyResult(user.id),
    prisma.benefitPayout.findFirst({ where: { userId: user.id, kind: PAYOUT_KIND.JOURNEY }, select: { paidAt: true } }),
  ]);

  // Share of the main profile fields that are filled in (shown as a progress bar).
  const p = user.profile;
  const completionFields = p
    ? [
        p.dateOfBirth,
        p.gender,
        p.bloodGroup,
        p.maritalStatus,
        p.address,
        p.city,
        p.state,
        p.pincode,
        p.nomineeName,
        p.educationDetails,
        p.bankAccountNumber,
        p.jobDetails,
        isPlaceholderPhoto(ownerViewPhotoUrl(user)) ? null : "photo",
      ]
    : [];
  const completion = completionFields.length
    ? Math.round((completionFields.filter(Boolean).length / completionFields.length) * 100)
    : 0;

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <p className="bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-xs font-bold uppercase tracking-widest text-transparent">
        My Profile
      </p>

      <div className="mt-2 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
        {/* Cover */}
        <div className="relative h-28 overflow-hidden bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 sm:h-32">
          <div className="absolute -left-10 -top-16 h-48 w-48 rounded-full bg-white/10" />
          <div className="absolute right-16 -top-10 h-32 w-32 rounded-full bg-white/10" />
          <div className="absolute -bottom-20 right-1/3 h-44 w-44 rounded-full bg-amber-300/20" />
          <span className="absolute right-4 top-4 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
            {isMember ? "★ Member" : "Customer"}
          </span>
        </div>

        <div className="px-6 pb-6 sm:px-8">
          <div className="relative z-10 -mt-10 flex flex-col gap-5 sm:flex-row sm:items-end">
            <PhotoEditField
              photoUrl={ownerViewPhotoUrl(user)}
              pendingApproval={Boolean(user.pendingPhotoUrl)}
              rejectionReason={user.photoRejectionReason}
              name={user.name}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold text-navy-900">{user.name}</h2>
            <span
              title="Your Member ID is permanent and can't be changed"
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-100 to-violet-100 px-3 py-1 text-xs font-bold text-indigo-700"
            >
              <Lock size={11} />
              {user.memberId}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-sky-700 ring-1 ring-sky-100">
              <Mail size={13} /> {user.email}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-100">
              <Phone size={13} /> {user.mobile}
            </span>
            {user.profile?.city && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-amber-700 ring-1 ring-amber-100">
                <MapPin size={13} /> {user.profile.city}
              </span>
            )}
            {user.profile?.bloodGroup && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-rose-700 ring-1 ring-rose-100">
                <Droplet size={13} /> {user.profile.bloodGroup}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-violet-700 ring-1 ring-violet-100">
              <CalendarDays size={13} /> Joined {user.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
            </span>
          </div>

          {user.profile && (
            <div className="mt-5 rounded-xl bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-navy-700">Profile completed</span>
                <span className="text-indigo-700">{completion}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all"
                  style={{ width: `${completion}%` }}
                />
              </div>
              {completion < 100 && (
                <p className="mt-1.5 text-[11px] text-navy-500">Fill in the remaining tabs below to complete your profile.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {journey?.ended && (
        <div className="mt-6">
          <JourneyResultCard result={journey} prizeGivenOn={journeyPrizeGiven?.paidAt} viewer="member" />
        </div>
      )}

      {user.profile ? (
        <ProfileTabs
          initialKey={initialTab}
          tabs={[
            {
              key: "personal",
              label: "Personal",
              content: (
                <PersonalInfoForm
                  name={user.name}
                  dateOfBirth={user.profile.dateOfBirth ? user.profile.dateOfBirth.toISOString().slice(0, 10) : null}
                  gender={user.profile.gender}
                  maritalStatus={user.profile.maritalStatus}
                  address={user.profile.address}
                  city={user.profile.city}
                  state={user.profile.state}
                  pincode={user.profile.pincode}
                  bio={user.profile.bio}
                  statusText={user.profile.statusText}
                />
              ),
            },
            {
              key: "blood-group",
              label: "Blood Group",
              content: (
                <BloodGroupForm
                  bloodGroup={user.profile.bloodGroup}
                  availableToDonateBlood={user.profile.availableToDonateBlood}
                />
              ),
            },
            {
              key: "nominee",
              label: "Nominee",
              content: (
                <NomineeForm
                  nomineeName={user.profile.nomineeName}
                  nomineeRelationship={user.profile.nomineeRelationship}
                  nomineeDateOfBirth={user.profile.nomineeDateOfBirth ? user.profile.nomineeDateOfBirth.toISOString().slice(0, 10) : null}
                />
              ),
            },
            {
              key: "contact",
              label: "Contact",
              content: <ContactDetailsForm email={user.email} mobile={user.mobile} />,
            },
            {
              key: "education",
              label: "Education",
              content: (
                <SingleTextAreaForm
                  action={updateEducationInfo}
                  fieldName="educationDetails"
                  label="Education details"
                  placeholder="Degree, institution, year of completion..."
                  defaultValue={user.profile.educationDetails}
                />
              ),
            },
            {
              key: "bank",
              label: "Bank Details",
              content: (
                <BankDetailsForm
                  bankAccountHolderName={user.profile.bankAccountHolderName}
                  bankName={user.profile.bankName}
                  bankAccountNumber={user.profile.bankAccountNumber}
                  bankIfscCode={user.profile.bankIfscCode}
                  bankBranchName={user.profile.bankBranchName}
                />
              ),
            },
            {
              key: "job",
              label: "Job",
              content: (
                <SingleTextAreaForm
                  action={updateJobInfo}
                  fieldName="jobDetails"
                  label="Job details"
                  placeholder="Occupation, company, experience..."
                  defaultValue={user.profile.jobDetails}
                />
              ),
            },
            {
              key: "hobby",
              label: "Hobby",
              content: (
                <SingleTextAreaForm
                  action={updateHobbyInfo}
                  fieldName="hobbies"
                  label="Hobbies"
                  placeholder="Reading, music, travel..."
                  defaultValue={user.profile.hobbies}
                />
              ),
            },
            {
              key: "sports",
              label: "Sports",
              content: (
                <SingleTextAreaForm
                  action={updateSportsInfo}
                  fieldName="sportsDetails"
                  label="Sports"
                  placeholder="Favourite sports, achievements..."
                  defaultValue={user.profile.sportsDetails}
                />
              ),
            },
            {
              key: "kyc",
              label: "KYC Documents",
              content: (
                <MyDocuments
                  documents={myDocuments.map((d) => ({
                    id: d.id,
                    documentType: d.documentType,
                    originalFileName: d.originalFileName,
                    status: d.status,
                    createdAt: d.createdAt.toLocaleDateString("en-IN"),
                  }))}
                />
              ),
            },
            {
              key: "login-history",
              label: "Login History",
              content: (
                <div className="overflow-hidden rounded-xl border border-navy-100">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                    <thead className="bg-navy-50 text-left text-navy-500">
                      <tr>
                        <th className="px-4 py-2 font-medium">Date &amp; time</th>
                        <th className="px-4 py-2 font-medium">IP address</th>
                        <th className="px-4 py-2 font-medium">Device / browser</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loginHistory.map((e) => (
                        <tr key={e.id} className="border-t border-navy-100">
                          <td className="px-4 py-2 text-navy-900">{e.createdAt.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-2 font-mono text-xs text-navy-700">{e.ipAddress ?? "—"}</td>
                          <td className="px-4 py-2 text-xs text-navy-500">{e.userAgent ?? "—"}</td>
                        </tr>
                      ))}
                      {loginHistory.length === 0 && (
                        <tr>
                          <td colSpan={3} className="px-4 py-6 text-center text-navy-500">
                            No recorded logins yet — this only tracks sign-ins after this feature was added.
                          </td>
                        </tr>
                      )}
                    </tbody>
                    </table>
                  </div>
                </div>
              ),
            },
            {
              key: "settings",
              label: "Setting",
              content: (
                <>
                  <PrivacySettingsForm
                    showPhotoToOthers={user.profile.showPhotoToOthers}
                    showOnlineStatus={user.profile.showOnlineStatus}
                    showPhotoInLevelChart={user.profile.showPhotoInLevelChart}
                    showMobileInLevelChart={user.profile.showMobileInLevelChart}
                    readReceiptsEnabled={user.profile.readReceiptsEnabled}
                    chatReachability={user.profile.chatReachability}
                  />
                  <div className="mt-10 border-t border-navy-100 pt-8">
                    <BlockedUsersList />
                  </div>
                  <div className="mt-10 border-t border-navy-100 pt-8">
                    <PasswordForm />
                  </div>
                </>
              ),
            },
          ]}
        />
      ) : (
        <>
          <p className="mt-6 text-sm text-navy-600">
            Only registered members have an extended profile. Customer accounts can still change
            their password below.
          </p>
          <div className="mt-10 border-t border-navy-100 pt-8">
            <PasswordForm />
          </div>
        </>
      )}
    </MemberPageShell>
  );
}
