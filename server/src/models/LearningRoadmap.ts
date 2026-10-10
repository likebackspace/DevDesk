import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const roadmapItemSchema = new Schema(
  {
    topic: { type: String, required: true },
    description: { type: String, default: '' },
    resources: [{ title: String, url: String }],
    tasks: [{ title: String, completed: { type: Boolean, default: false } }],
    practiceProblems: [{ title: String, url: String }],
    completed: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: true },
);

const learningRoadmapSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    careerGoal: { type: String, default: '' },
    items: [roadmapItemSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type ILearningRoadmap = InferSchemaType<typeof learningRoadmapSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const LearningRoadmap: Model<ILearningRoadmap> =
  mongoose.models.LearningRoadmap ||
  mongoose.model<ILearningRoadmap>('LearningRoadmap', learningRoadmapSchema);
