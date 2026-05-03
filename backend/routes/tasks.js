const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

const checkProjectAccess = async (projectId, userId, userRole) => {
  const project = await Project.findById(projectId);
  if (!project) return null;
  const isOwner = project.owner.toString() === userId.toString();
  const isMember = project.members.some(m => m.user.toString() === userId.toString());
  if (!isOwner && !isMember && userRole !== 'admin') return null;
  return project;
};

// @GET /api/tasks - Get tasks (with filters)
router.get('/', protect, async (req, res) => {
  try {
    const { project, status, priority, assignee, overdue, myTasks } = req.query;

    // Get user's projects
    const userProjects = await Project.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }]
    }).select('_id');
    const projectIds = userProjects.map(p => p._id);

    let filter = { project: { $in: projectIds } };
    if (project) filter.project = project;
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignee) filter.assignee = assignee;
    if (myTasks === 'true') filter.assignee = req.user._id;
    if (overdue === 'true') {
      filter.dueDate = { $lt: new Date() };
      filter.status = { $ne: 'done' };
    }

    const tasks = await Task.find(filter)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .populate('project', 'name color')
      .sort({ createdAt: -1 });

    res.json({ success: true, tasks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/tasks - Create task
router.post('/', protect, [
  body('title').trim().notEmpty().withMessage('Task title required'),
  body('project').notEmpty().withMessage('Project is required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const { title, description, project, assignee, priority, dueDate, tags, status } = req.body;

    const proj = await checkProjectAccess(project, req.user._id, req.user.role);
    if (!proj) return res.status(403).json({ success: false, message: 'Access denied to project' });

    const task = await Task.create({
      title, description, project, assignee, priority, dueDate, tags, status,
      createdBy: req.user._id
    });

    await task.populate([
      { path: 'assignee', select: 'name email' },
      { path: 'createdBy', select: 'name email' },
      { path: 'project', select: 'name color' }
    ]);

    res.status(201).json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/tasks/:id - Get single task
router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .populate('project', 'name color members owner')
      .populate('comments.user', 'name email');

    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const proj = await checkProjectAccess(task.project._id, req.user._id, req.user.role);
    if (!proj) return res.status(403).json({ success: false, message: 'Access denied' });

    res.json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @PUT /api/tasks/:id - Update task
router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const proj = await checkProjectAccess(task.project, req.user._id, req.user.role);
    if (!proj) return res.status(403).json({ success: false, message: 'Access denied' });

    const { title, description, assignee, priority, status, dueDate, tags } = req.body;
    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      { title, description, assignee, priority, status, dueDate, tags },
      { new: true, runValidators: true }
    ).populate([
      { path: 'assignee', select: 'name email' },
      { path: 'createdBy', select: 'name email' },
      { path: 'project', select: 'name color' }
    ]);

    res.json({ success: true, task: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @PATCH /api/tasks/:id/status - Update status only
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const proj = await checkProjectAccess(task.project, req.user._id, req.user.role);
    if (!proj) return res.status(403).json({ success: false, message: 'Access denied' });

    task.status = req.body.status;
    await task.save();
    await task.populate([
      { path: 'assignee', select: 'name email' },
      { path: 'project', select: 'name color' }
    ]);
    res.json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/tasks/:id/comments - Add comment
router.post('/:id/comments', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    task.comments.push({ user: req.user._id, text: req.body.text });
    await task.save();
    await task.populate('comments.user', 'name email');
    res.json({ success: true, comments: task.comments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @DELETE /api/tasks/:id - Delete task
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const proj = await checkProjectAccess(task.project, req.user._id, req.user.role);
    if (!proj) return res.status(403).json({ success: false, message: 'Access denied' });

    const isOwner = task.createdBy.toString() === req.user._id.toString();
    const projectOwner = proj.owner.toString() === req.user._id.toString();
    if (!isOwner && !projectOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this task' });
    }

    await Task.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/tasks/dashboard/stats - Dashboard stats
router.get('/dashboard/stats', protect, async (req, res) => {
  try {
    const userProjects = await Project.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }]
    }).select('_id');
    const projectIds = userProjects.map(p => p._id);

    const [taskStats, myTaskStats, overdueCount, recentTasks] = await Promise.all([
      Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Task.aggregate([
        { $match: { project: { $in: projectIds }, assignee: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Task.countDocuments({
        project: { $in: projectIds },
        dueDate: { $lt: new Date() },
        status: { $ne: 'done' }
      }),
      Task.find({ project: { $in: projectIds } })
        .populate('assignee', 'name')
        .populate('project', 'name color')
        .sort({ updatedAt: -1 })
        .limit(5)
    ]);

    const stats = { todo: 0, in_progress: 0, review: 0, done: 0 };
    taskStats.forEach(s => stats[s._id] = s.count);

    const myStats = { todo: 0, in_progress: 0, review: 0, done: 0 };
    myTaskStats.forEach(s => myStats[s._id] = s.count);

    res.json({
      success: true,
      stats: {
        totalTasks: Object.values(stats).reduce((a, b) => a + b, 0),
        tasksByStatus: stats,
        myTasksByStatus: myStats,
        overdueCount,
        projectCount: projectIds.length,
        recentTasks
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
