export function formatDate({ date }: { date: Date }): string {
	return date.toLocaleDateString("es-ES", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}
