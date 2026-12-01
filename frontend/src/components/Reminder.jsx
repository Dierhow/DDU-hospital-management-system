export default function Reminder({ icon: Icon, tone, title, text }) {
  return (
    <div className="reminder">
      <div className={`reminder-icon ${tone}`}>
        <Icon size={18} />
      </div>

      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
