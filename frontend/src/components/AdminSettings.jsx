
import { useState } from "react";
import {
    AlertTriangle,
    KeyRound,
    Save,
    UserRound,
    X,
    CheckCircle,
} from "lucide-react";

import FormField from "./FormField";
import PasswordInput from "./PasswordInput";
import { adminApi } from "../services/adminApi";

const EMPTY_PASSWORDS = {
    current_password: "",
    password: "",
    password_confirmation: "",
};

export default function AdminSettings({ profile, onProfileSaved }) {
    const [details, setDetails] = useState({
        first_name: profile?.first_name ?? "",
        middle_name: profile?.middle_name ?? "",
        last_name: profile?.last_name ?? "",
        phone: profile?.phone ?? "",
        email: profile?.email ?? "",
    });

    const [detailErrors, setDetailErrors] = useState({});
    const [savingDetails, setSavingDetails] = useState(false);

    const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
    const [passwordErrors, setPasswordErrors] = useState({});
    const [savingPassword, setSavingPassword] = useState(false);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");

    // Update profile fields.
    const setDetail = (field) => (e) => {
        setDetails((previous) => ({
            ...previous,
            [field]: e.target.value,
        }));
    };

    // Update password fields.
    const setPassword = (field) => (e) => {
        setPasswords((previous) => ({
            ...previous,
            [field]: e.target.value,
        }));
    };

    // Save administrator profile.
    async function saveDetails(event) {
        event.preventDefault();

        setMessage("");
        setDetailErrors({});
        setSavingDetails(true);

        try {
            const response = await adminApi.updateProfile(details);

            const updatedUser = response.user ?? response;

            setDetails({
                first_name: updatedUser.first_name ?? details.first_name,
                middle_name: updatedUser.middle_name ?? details.middle_name,
                last_name: updatedUser.last_name ?? details.last_name,
                phone: updatedUser.phone ?? details.phone,
                email: updatedUser.email ?? details.email,
            });
            onProfileSaved(updatedUser);

            setMessageType("success");
            setMessage("Your profile was saved successfully.");
        } catch (error) {
            setDetailErrors(error.fields ?? {});
            setMessageType("error");
            setMessage(error.message || "Unable to save your profile.");
        } finally {
            setSavingDetails(false);
        }
    }

    // Change administrator password.
    async function savePassword(event) {
        event.preventDefault();

        setMessage("");
        setPasswordErrors({});

        if (passwords.password !== passwords.password_confirmation) {
            setPasswordErrors({
                password_confirmation: "Passwords do not match.",
            });
            return;
        }

        setSavingPassword(true);

        try {
            await adminApi.changePassword(passwords);

            setPasswords({ ...EMPTY_PASSWORDS });

            setMessageType("success");
            setMessage("Password changed successfully.");
        } catch (error) {
            setPasswordErrors(error.fields ?? {});
            setMessageType("error");
            setMessage(error.message || "Unable to change your password.");
        } finally {
            setSavingPassword(false);
        }
    }

    return (
        <>
            {/* Notification */}
            {message && (
                <div
                    className={`notice ${messageType}`}
                    role="status"
                >
                    {messageType === "success" ? (
                        <CheckCircle size={18} />
                    ) : (
                        <AlertTriangle size={18} />
                    )}

                    <span>{message}</span>

                    <button
                        className="icon-button"
                        onClick={() => setMessage("")}
                        aria-label="Dismiss"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Profile settings */}
            <section className="panel consultation-panel admin-form-panel">

                <form
                    className="consultation-form admin-form"
                    onSubmit={saveDetails}
                    noValidate
                >
                    <div className="form-heading">
                        <UserRound size={19} />
                        <h2>My profile</h2>
                    </div>

                    <div className="form-grid-3">

                        <FormField
                            label="First name"
                            error={detailErrors.first_name}
                        >
                            <input
                                value={details.first_name}
                                onChange={setDetail("first_name")}
                                required
                            />
                        </FormField>

                        <FormField
                            label="Middle name"
                            optional
                            error={detailErrors.middle_name}
                        >
                            <input
                                value={details.middle_name}
                                onChange={setDetail("middle_name")}
                            />
                        </FormField>

                        <FormField
                            label="Last name"
                            error={detailErrors.last_name}
                        >
                            <input
                                value={details.last_name}
                                onChange={setDetail("last_name")}
                                required
                            />
                        </FormField>

                    </div>

                    <div className="form-grid">

                        <FormField
                            label="Email address"
                            error={detailErrors.email}
                        >
                            <input
                                type="email"
                                value={details.email}
                                onChange={setDetail("email")}
                                required
                            />
                        </FormField>

                        <FormField
                            label="Phone"
                            error={detailErrors.phone}
                        >
                            <input
                                type="tel"
                                value={details.phone}
                                onChange={setDetail("phone")}
                                required
                            />
                        </FormField>

                    </div>

                    <div className="form-grid">

                        <label>
                            <span>Username</span>
                            <input
                                value={profile?.username ?? ""}
                                disabled
                                readOnly
                            />
                        </label>

                        <label>
                            <span>Role</span>
                            <input
                                value="Administrator"
                                disabled
                                readOnly
                            />
                        </label>

                    </div>

                    <div className="form-footer">

                        <span className="form-hint">
                            Username and role cannot be changed here.
                        </span>

                        <button
                            type="submit"
                            className="button button-primary"
                            disabled={savingDetails || savingPassword}
                        >
                            <Save size={17} />
                            {savingDetails ? "Saving..." : "Save profile"}
                        </button>

                    </div>

                </form>
            </section>

            {/* Password settings */}
            <section className="panel consultation-panel admin-form-panel">

                <form
                    className="consultation-form admin-form"
                    onSubmit={savePassword}
                    noValidate
                >

                    <div className="form-heading">
                        <KeyRound size={19} />
                        <h2>Change password</h2>
                    </div>

                    <FormField
                        label="Current password"
                        error={passwordErrors.current_password}
                    >
                        <PasswordInput
                            value={passwords.current_password}
                            onChange={setPassword("current_password")}
                            autoComplete="current-password"
                        />
                    </FormField>

                    <div className="form-grid">

                        <FormField
                            label="New password"
                            error={passwordErrors.password}
                        >
                            <PasswordInput
                                value={passwords.password}
                                onChange={setPassword("password")}
                                autoComplete="new-password"
                            />
                        </FormField>

                        <FormField
                            label="Confirm new password"
                            error={passwordErrors.password_confirmation}
                        >
                            <PasswordInput
                                value={passwords.password_confirmation}
                                onChange={setPassword("password_confirmation")}
                                autoComplete="new-password"
                            />
                        </FormField>

                    </div>

                    <div className="form-footer">

                        <span className="form-hint">
                            8+ characters with letters and numbers.
                        </span>

                        <button
                            type="submit"
                            className="button button-primary"
                            disabled={savingPassword || savingDetails}
                        >
                            <KeyRound size={17} />
                            {savingPassword ? "Changing..." : "Change password"}
                        </button>

                    </div>

                </form>
            </section>
        </>
    );
}
