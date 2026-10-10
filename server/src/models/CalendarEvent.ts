import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const calendarEventSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    type: {
      type: String,
      enum: [
        'assignment',
        'exam',
        'project_deadline',
        'task',
        'dsa_revision',
        'contest',
        'hackathon',
        'personal',
      ],
      default: 'personal',
      index: true,
    },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date },
    allDay: { type: Boolean, default: false },
    reminderAt: { type: Date },
    relatedId: { type: Schema.Types.ObjectId },
    color: { type: String, default: '#3b82f6' },
  },
  { timestamps: true },
);

calendarEventSchema.index({ userId: 1, startAt: 1, endAt: 1 });

export type ICalendarEvent = InferSchemaType<typeof calendarEventSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const CalendarEvent: Model<ICalendarEvent> =
  mongoose.models.CalendarEvent || mongoose.model<ICalendarEvent>('CalendarEvent', calendarEventSchema);
