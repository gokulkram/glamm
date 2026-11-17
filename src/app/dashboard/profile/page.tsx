import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { PersonalInfoForm, BankDetailsForm, SingleTextAreaForm, ContactDetailsForm } from "@/components/profile/profile-form";
import { PasswordForm } from "@/components/profile/password-form";
import { PhotoEditField } from "@/components/profile/photo-edit-field";
import { PrivacySettingsForm } from "@/components/profile/privacy-settings-form";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { MyDocuments } from "@/components/profile/my-documents";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { getMemberDocuments, getLoginHistory } from "@/lib/admin/member-management";
import {
  updateEducationInfo,
  updateJobInfo,
  updateHobbyInfo,
  updateFamilyInfo,
  updateSportsInfo,
} from "@/app/actions/profile";

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/profile");

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    include: { profile: true },
  });
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, myDocuments, loginHistory] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    user.profile ? getMemberDocuments(user.id) : [],
    user.profile ? getLoginHistory(user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h2 className="text-lg font-semibold text-navy-900">My Profile</h2>
      <p className="mt-1 text-sm text-navy-600">
        {user.memberId} · {user.email} · {user.mobile}
      </p>

      <div className="mt-6">
        <PhotoEditField photoUrl={user.photoUrl} />
      </div>

      {user.profile ? (
        <ProfileTabs
          tabs={[
            {
              key: "personal",
              label: "Personal",
              content: (
                <PersonalInfoForm
                  name={user.name}
                  dateOfBirth={user.profile.dateOfBirth ? user.profile.dateOfBirth.toISOString().slice(0, 10) : null}
                  gender={user.profile.gender}
                  bloodGroup={user.profile.bloodGroup}
                  maritalStatus={user.profile.maritalStatus}
                  address={user.profile.address}
                  city={user.profile.city}
                  state={user.profile.state}
                  pincode={user.profile.pincode}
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
              key: "family",
              label: "Family detail",
              content: (
                <SingleTextAreaForm
                  action={updateFamilyInfo}
                  fieldName="familyDetails"
                  label="Family details"
                  placeholder="Spouse, children, family members..."
                  defaultValue={user.profile.familyDetails}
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
                    chatReachability={user.profile.chatReachability}
                  />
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
