const errors: Record<string, string> = {
  name: "Enter a package name.",
  duration: "Duration must be a whole number of minutes.",
  price: "Enter a price like 0.50.",
  speed: "Enter download and upload speeds in Mbps.",
  devices: "Device limit must be between 1 and 10.",
  generate: "Could not generate those tokens. Check the package and try again.",
  empty: "No unused tokens are left for that package.",
  stock: "No unused tokens are left for that package. Generate some, or choose another pass.",
  missing: "That code is not an unused token for this package.",
  amount: "Enter the amount taken, like 0.50.",
  sale: "That token could not be sold. It may already be sold.",
  disable: "That token could not be disabled.",
  disconnect: "That connection is already closed.",
  expire: "That token is not in use.",
  place: "Enter the hotspot name, network name, and city.",
  support: "Enter the business name and a short note for customers.",
};

const notices: Record<string, string> = {
  saved: "Saved.",
  sold: "Sale recorded. Read the newest token code to the customer. Their time starts when they enter it.",
  disabled: "Token disabled. It can no longer be used.",
  disconnected: "Device disconnected. Remaining time is unchanged.",
  expired: "Token ended. The customer will need a new one.",
};

export function Notice({ notice, error }: { notice?: string; error?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
        {errors[error] ?? "That did not work. Check the form and try again."}
      </p>
    );
  }
  if (!notice || !notices[notice]) return null;
  return <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notices[notice]}</p>;
}
